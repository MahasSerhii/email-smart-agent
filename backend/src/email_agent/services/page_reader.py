from dataclasses import dataclass
from urllib.parse import urljoin, urlsplit

from email_agent.constants.enums import HttpMethod
from email_agent.constants.limits import (
    CRAWLER_AGENT,
    LINKED_PAGE_MAX_CHARS,
    LINKED_PAGES_MAX,
    MAX_REDIRECTS,
    PAGE_PROMPT_MAX_CHARS,
    PAGE_RESPONSE_MAX_BYTES,
    REDIRECT_STATUSES,
    TEXT_CONTENT_TYPES,
)
from email_agent.exceptions import AppException
from email_agent.services.api_caller import ApiCaller, ApiResponse
from email_agent.utils.html_text import html_to_text
from email_agent.utils.page_links import same_site_links
from email_agent.utils.page_redirect import redirect_target
from email_agent.utils.text_util import truncate
from email_agent.utils.url_template import host_of, is_valid_url

HTML_TYPES = ("text/html", "application/xhtml+xml")
NOT_READABLE = "The page has no readable text"


@dataclass(frozen=True)
class PageResult:
    url: str
    host: str
    ok: bool
    title: str
    text: str
    links: tuple[str, ...] = ()


class PageReader:
    def __init__(self, caller: ApiCaller) -> None:
        self._caller = caller

    async def read(self, url: str, max_chars: int = PAGE_PROMPT_MAX_CHARS) -> PageResult:
        host = host_of(url)
        try:
            response = await self._get(url)
        except AppException as error:
            return PageResult(url, host, False, "", str(error.code))
        if not response.ok:
            return PageResult(url, host, False, "", f"HTTP {response.status}")
        kind = response.content_type.split(";")[0].strip().lower()
        if kind not in TEXT_CONTENT_TYPES:
            return PageResult(url, host, False, "", NOT_READABLE)
        title, text = (
            html_to_text(response.text, url) if kind in HTML_TYPES else ("", response.text)
        )
        if not text.strip():
            return PageResult(url, host, False, title, NOT_READABLE)
        links = same_site_links(response.text, url, LINKED_PAGES_MAX) if kind in HTML_TYPES else ()
        return PageResult(url, host, True, title, truncate(text, max_chars), links)

    async def read_site(self, url: str, max_chars: int) -> PageResult:
        page = await self.read(url, max_chars)
        if not page.ok:
            return page
        sections = [page.text]
        for link in page.links:
            extra = await self.read(link, LINKED_PAGE_MAX_CHARS)
            if extra.ok:
                sections.append(f"## {urlsplit(link).path or link}\n{extra.text}")
        return PageResult(
            url, page.host, True, page.title, truncate("\n\n".join(sections), max_chars)
        )

    async def _get(self, url: str) -> ApiResponse:
        current = url
        headers = {"Accept": "text/html,text/plain;q=0.9", "User-Agent": CRAWLER_AGENT}
        for _ in range(MAX_REDIRECTS + 1):
            response = await self._caller.call(
                HttpMethod.GET, current, headers, max_bytes=PAGE_RESPONSE_MAX_BYTES
            )
            if response.status in REDIRECT_STATUSES and response.location:
                current = urljoin(current, response.location)
            else:
                stub = redirect_target(response.text, current) if response.ok else None
                if stub is None:
                    return response
                current = stub
            if not is_valid_url(current):
                return response
        return response
