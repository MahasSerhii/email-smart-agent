import re

MIN_CHARS = 20
PROBE_CHARS = 60


def _squash(text: str) -> str:
    return re.sub(r"[\s>]+", "", text).lower()


def quotes_reply(body: str, reply: str) -> bool:
    probe = _squash(reply)[:PROBE_CHARS]
    return len(probe) >= MIN_CHARS and probe in _squash(body)
