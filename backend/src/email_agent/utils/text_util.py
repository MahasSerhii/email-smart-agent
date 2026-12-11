import re

ELLIPSIS = "…"
WHITESPACE = re.compile(r"\s+")


def truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[: limit - len(ELLIPSIS)] + ELLIPSIS


def collapse_whitespace(text: str) -> str:
    return WHITESPACE.sub(" ", text).strip()
