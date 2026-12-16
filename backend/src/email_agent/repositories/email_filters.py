from datetime import UTC, date, datetime, time, timedelta

from email_agent.models.email_filters import EmailFilters

LIKE_ESCAPES = str.maketrans({"\\": "\\\\", "%": "\\%", "_": "\\_"})
SIZE_SQL = (
    "(length(e.body) + COALESCE((SELECT SUM(a.size_bytes) FROM attachments a"
    " WHERE a.email_id = e.id), 0))"
)
FILTER_SQL = f"""
  AND (%s::text IS NULL OR e.from_address ILIKE %s::text)
  AND (%s::text IS NULL OR e.subject ILIKE %s::text)
  AND NOT EXISTS (SELECT 1 FROM unnest(%s::text[]) w
                  WHERE NOT (e.subject ILIKE w OR e.body ILIKE w))
  AND NOT EXISTS (SELECT 1 FROM unnest(%s::text[]) w
                  WHERE e.subject ILIKE w OR e.body ILIKE w)
  AND (%s::bigint IS NULL OR {SIZE_SQL} >= %s::bigint)
  AND (%s::bigint IS NULL OR {SIZE_SQL} <= %s::bigint)
  AND (%s::timestamptz IS NULL OR e.received_at >= %s::timestamptz)
  AND (%s::timestamptz IS NULL OR e.received_at < %s::timestamptz)
  AND (NOT %s::boolean OR EXISTS (SELECT 1 FROM attachments a WHERE a.email_id = e.id))"""


def like_pattern(text: str | None) -> str | None:
    cleaned = (text or "").strip()
    return f"%{cleaned.translate(LIKE_ESCAPES)}%" if cleaned else None


def word_patterns(text: str | None) -> list[str]:
    return [f"%{word.translate(LIKE_ESCAPES)}%" for word in (text or "").split()]


def _midnight(day: date | None) -> datetime | None:
    return datetime.combine(day, time.min, tzinfo=UTC) if day else None


def filter_params(filters: EmailFilters) -> tuple[str | int | datetime | list[str] | None, ...]:
    sender = like_pattern(filters.sender)
    subject = like_pattern(filters.subject)
    date_from = _midnight(filters.date_from)
    date_to = _midnight(filters.date_to + timedelta(days=1) if filters.date_to else None)
    return (
        sender,
        sender,
        subject,
        subject,
        word_patterns(filters.has_words),
        word_patterns(filters.not_words),
        filters.min_size_bytes,
        filters.min_size_bytes,
        filters.max_size_bytes,
        filters.max_size_bytes,
        date_from,
        date_from,
        date_to,
        date_to,
        filters.has_attachment,
    )
