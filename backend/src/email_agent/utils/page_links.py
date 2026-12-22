from html.parser import HTMLParser
from urllib.parse import urldefrag, urljoin, urlsplit

from email_agent.constants.limits import LINK_SKIPPED_EXTENSIONS

WEB_SCHEMES = ("http", "https")


class _Anchors(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.hrefs: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag != "a":
            return
        self.hrefs.extend(value for name, value in attrs if name == "href" and value)


def _clean(base: str, href: str) -> str | None:
    absolute = urldefrag(urljoin(base, href.strip())).url
    parts = urlsplit(absolute)
    if parts.scheme not in WEB_SCHEMES or parts.netloc != urlsplit(base).netloc:
        return None
    if parts.path.lower().endswith(LINK_SKIPPED_EXTENSIONS):
        return None
    return parts._replace(query="").geturl()


def same_site_links(html: str, base: str, limit: int) -> tuple[str, ...]:
    parser = _Anchors()
    parser.feed(html)
    parser.close()
    own = _clean(base, base)
    found: dict[str, None] = {}
    for href in parser.hrefs:
        link = _clean(base, href)
        if link is not None and link.rstrip("/") != (own or "").rstrip("/"):
            found.setdefault(link.rstrip("/") or link, None)
    return tuple(found)[:limit]
