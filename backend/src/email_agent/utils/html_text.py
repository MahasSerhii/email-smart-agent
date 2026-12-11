import re
from html import unescape
from html.parser import HTMLParser

from email_agent.constants.limits import PAGE_TITLE_MAX_CHARS, SKIPPED_HTML_TAGS

SPACES = re.compile(r"[ \t\r\f\v]+")
BLANK_LINES = re.compile(r"\n\s*\n+")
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
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.title = ""
        self._skip = 0
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in SKIPPED_HTML_TAGS:
            self._skip += 1
        elif tag == "title":
            self._in_title = True
        elif tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag in SKIPPED_HTML_TAGS and self._skip:
            self._skip -= 1
        elif tag == "title":
            self._in_title = False
        elif tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        elif not self._skip:
            self.parts.append(data)


def html_to_text(html: str) -> tuple[str, str]:
    extractor = _Extractor()
    extractor.feed(html)
    extractor.close()
    body = unescape("".join(extractor.parts))
    lines = [SPACES.sub(" ", line).strip() for line in body.split("\n")]
    text = BLANK_LINES.sub("\n", "\n".join(line for line in lines if line))
    title = SPACES.sub(" ", unescape(extractor.title)).strip()[:PAGE_TITLE_MAX_CHARS]
    return title, text.strip()
