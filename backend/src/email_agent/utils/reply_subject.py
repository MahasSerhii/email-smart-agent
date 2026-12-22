import re

REPLY_PREFIX = "Re: "
ANSWERED = re.compile(r"^\s*(re|aw|odp|відп)\s*:", re.IGNORECASE)


def reply_subject(original: str, limit: int) -> str:
    clean = " ".join(original.split())
    title = clean if ANSWERED.match(clean) else f"{REPLY_PREFIX}{clean}"
    return title[:limit]
