import re

PREFIX = re.compile(r"^\s*((re|fw|fwd|aw|wg|odp|vs|відп|пер)\s*:\s*)+", re.IGNORECASE)
SQL_PREFIX = r"^\s*((re|fw|fwd|aw|wg|odp|vs|відп|пер)\s*:\s*)+"


def normalize_subject(subject: str) -> str:
    return PREFIX.sub("", subject).strip().lower()
