import re
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

from email_agent.constants.limits import PAGE_TITLE_MAX_CHARS, SKIPPED_HTML_TAGS

SPACES = re.compile(r"[ \t\r\f\v]+")
BLANK_LINES = re.compile(r"\n\s*\n+")
LINK_SCHEMES = ("http", "https", "mailto", "tel")
LINK_REGION_TAGS = ("nav", "header", "footer", "aside")
LINKS_TITLE = "Links"
LINKS_MAX = 30
BLOCK_TAGS = {
    "p",
    "div",
    "br",
    "li",
    "tr",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "section",
    "article",
}


class _Extractor(HTMLParser):
    def __init__(self, base: str) -> None:
        super().__init__(convert_charrefs=True)
        self._base = base
        self._href = ""
        self._region = 0
        self._label: list[str] = []
        self._hint = ""
        self.links: list[tuple[str, str]] = []
        self.parts: list[str] = []
        self.title = ""
        self._skip = 0
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in SKIPPED_HTML_TAGS:
            self._skip += 1
            if tag in LINK_REGION_TAGS:
                self._region += 1
        elif tag == "title":
            self._in_title = True
        elif tag == "a":
            values = dict(attrs)
            self._href = self._link(values.get("href") or "")
            self._hint = (values.get("aria-label") or values.get("title") or "").strip()
            self._label = []
        elif tag in BLOCK_TAGS:
            self.parts.append("\n")

    def _link(self, href: str) -> str:
        target = href.strip()
        absolute = urljoin(self._base, target) if target and not target.startswith("#") else ""
        return absolute if urlsplit(absolute).scheme in LINK_SCHEMES else ""

    def handle_endtag(self, tag: str) -> None:
        if tag in SKIPPED_HTML_TAGS and self._skip:
            self._skip -= 1
            if tag in LINK_REGION_TAGS and self._region:
                self._region -= 1
        elif tag == "title":
            self._in_title = False
        elif tag == "a":
            if self._href and not self._skip:
                self.parts.append(f" ({self._href})")
            elif self._href and self._region:
                label = SPACES.sub(" ", " ".join(self._label)).strip() or self._hint
                self.links.append((label, self._href))
            self._href = ""
        elif tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        elif not self._skip:
            self.parts.append(data)
        elif self._href and self._region:
            self._label.append(data)


def html_to_text(html: str, base: str = "") -> tuple[str, str]:
    extractor = _Extractor(base)
    extractor.feed(html)
    extractor.close()
    body = unescape("".join(extractor.parts))
    lines = [SPACES.sub(" ", line).strip() for line in body.split("\n")]
    text = BLANK_LINES.sub("\n", "\n".join(line for line in lines if line))
    title = SPACES.sub(" ", unescape(extractor.title)).strip()[:PAGE_TITLE_MAX_CHARS]
    return title, _with_menu_links(text.strip(), extractor.links)


def _with_menu_links(text: str, links: list[tuple[str, str]]) -> str:
    seen: set[str] = set()
    lines: list[str] = []
    for label, href in links:
        if href in seen or href in text:
            continue
        seen.add(href)
        lines.append(f"- {label}: {href}" if label else f"- {href}")
    if not lines:
        return text
    return "\n".join([text, "", f"{LINKS_TITLE}:", *lines[:LINKS_MAX]])
