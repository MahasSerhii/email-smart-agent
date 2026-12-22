import re
from dataclasses import dataclass
from datetime import datetime, timedelta
from email.utils import format_datetime
from pathlib import Path

EMAIL_PATTERN = "*.eml"
EMAILS_FOLDER = "emails"
DATA_FOLDER = "data"
DATA_SUFFIXES = frozenset({".csv", ".md", ".txt"})
PLACEHOLDER = re.compile(r"\{\{(date|work|rfc):([+-]?\d+)\}\}")
FIRST_WEEKEND_DAY = 5


@dataclass(frozen=True)
class DemoFile:
    name: str
    text: str


@dataclass(frozen=True)
class DemoPack:
    emails: list[str]
    data: list[DemoFile]


def load_demo_pack(demo_dir: str) -> DemoPack:
    root = Path(demo_dir)
    emails = [
        path.read_text(encoding="utf-8")
        for path in sorted(root.joinpath(EMAILS_FOLDER).glob(EMAIL_PATTERN))
    ]
    data = [
        DemoFile(path.name, path.read_text(encoding="utf-8"))
        for path in sorted(root.joinpath(DATA_FOLDER).iterdir())
        if path.suffix in DATA_SUFFIXES
    ]
    return DemoPack(emails, data)


def count_demo_emails(demo_dir: str) -> int:
    return len(list(Path(demo_dir, EMAILS_FOLDER).glob(EMAIL_PATTERN)))


def _working_day(start: datetime, count: int) -> datetime:
    day = start
    left = count
    while left > 0:
        day += timedelta(days=1)
        if day.weekday() < FIRST_WEEKEND_DAY:
            left -= 1
    return day


def _fill(kind: str, amount: int, now: datetime) -> str:
    match kind:
        case "date":
            return (now + timedelta(days=amount)).date().isoformat()
        case "work":
            return _working_day(now, amount).date().isoformat()
        case _:
            return format_datetime(now + timedelta(hours=amount))


def render_demo_text(text: str, now: datetime) -> str:
    return PLACEHOLDER.sub(lambda hit: _fill(hit.group(1), int(hit.group(2)), now), text)
