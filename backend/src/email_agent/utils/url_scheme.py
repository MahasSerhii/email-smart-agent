import re

SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)
DEFAULT_SCHEME = "https://"


def with_scheme(value: str) -> str:
    text = value.strip()
    if not text or SCHEME.match(text):
        return text
    return DEFAULT_SCHEME + text.removeprefix("//")
