from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class EmailFilters:
    sender: str | None = None
    subject: str | None = None
    has_words: str | None = None
    not_words: str | None = None
    min_size_bytes: int | None = None
    max_size_bytes: int | None = None
    date_from: date | None = None
    date_to: date | None = None
    has_attachment: bool = False
