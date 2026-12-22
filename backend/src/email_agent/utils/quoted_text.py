import re

REPLY_HEADERS = tuple(
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"^\s*on\s.+\bwrote:\s*$",
        r"^\s*.+<[^<>\s]+@[^<>\s]+>:\s*$",
        r"^\s*.+(?:написал|написала|написав|napsal|napsala|schrieb)\S*\s*:\s*$",
        r"^\s*-{2,}\s*(?:original message|forwarded message|пересланное сообщение)",
        r"^\s*_{5,}\s*$",
    )
)
QUOTE_MARK = ">"
CONTEXT_LINES = 2


def strip_quoted(text: str) -> str:
    lines = text.replace("\r\n", "\n").split("\n")
    cut = len(lines)
    for index, line in enumerate(lines):
        if any(pattern.match(line) for pattern in REPLY_HEADERS):
            cut = index
            break
        if line.lstrip().startswith(QUOTE_MARK):
            cut = index
            break
    kept = "\n".join(lines[:cut]).strip()
    return kept or text.strip()
