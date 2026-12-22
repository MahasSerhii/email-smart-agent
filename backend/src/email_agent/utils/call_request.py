import re

CALL_REQUEST = re.compile(
    r"\b(?:call|phone|ring)\s+(?:me|us)\b"
    r"|\bcall\s+(?:back|about)\b"
    r"|\b(?:can|could|would|will)\s+(?:you|someone|anyone)\s+(?:please\s+)?(?:call|phone|ring)\b"
    r"|\bgive\s+(?:me|us)\s+a\s+(?:call|ring)\b"
    r"|\bcall-?back\b|\bphone\s+call\b|\bby\s+phone\b|\bon\s+the\s+phone\b"
    r"|\bruf\w*\s+(?:sie\s+)?mich\s+an\b|\banrufen\b|\brückruf\b|\btelefonisch\b|\btelefonat\b"
    r"|\bzavolat\b|\bzavolejte\b|\bzavol[aá]m\b|\btelefon[aá]t\b|\btelefonicky\b",
    re.IGNORECASE,
)
CALL_REQUEST_UK = re.compile(r"зателефону\S*|подзвон\S*|передзвон\S*", re.IGNORECASE)
CLOCK_TIME = re.compile(r"\b\d{1,2}:\d{2}\b")


def asks_for_call(text: str) -> bool:
    return bool(CALL_REQUEST.search(text) or CALL_REQUEST_UK.search(text))


def has_booked_time(reply: str) -> bool:
    return bool(CLOCK_TIME.search(reply))
