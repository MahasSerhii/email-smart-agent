import re
from datetime import date as date_type

from email_agent.constants.limits import (
    MAX_FREE_SLOTS,
    MINUTES_PER_HOUR,
    SLOT_STEP_MINUTES,
    WORK_DAY_END_HOUR,
    WORK_DAY_START_HOUR,
)
from email_agent.models.agent import CalendarEvent, TimeSlot

UNFOLD = re.compile(r"\r?\n[ \t]")
EVENT_BLOCK = re.compile(r"BEGIN:VEVENT(.*?)END:VEVENT", re.DOTALL)
DATE_TIME = re.compile(r"(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?")
DAY_MINUTES = 24 * MINUTES_PER_HOUR
WORK_START = WORK_DAY_START_HOUR * MINUTES_PER_HOUR
WORK_END = WORK_DAY_END_HOUR * MINUTES_PER_HOUR
FIRST_WEEKEND_DAY = 5


def _moment(block: str, prop: str) -> tuple[str, int, bool] | None:
    line = next((entry for entry in block.splitlines() if entry.startswith(prop)), None)
    if line is None:
        return None
    match = DATE_TIME.search(line.split(":", 1)[-1])
    if not match:
        return None
    year, month, day, hour, minute = match.groups()
    all_day = hour is None
    minutes = 0 if all_day else int(hour) * MINUTES_PER_HOUR + int(minute)
    return f"{year}-{month}-{day}", minutes, all_day


def parse_ics(text: str) -> list[CalendarEvent]:
    events: list[CalendarEvent] = []
    for match in EVENT_BLOCK.finditer(UNFOLD.sub("", text)):
        start = _moment(match.group(1), "DTSTART")
        end = _moment(match.group(1), "DTEND")
        if start is None:
            continue
        day, minutes, all_day = start
        if all_day:
            events.append(CalendarEvent(date=day, start_minute=0, end_minute=DAY_MINUTES))
        elif end is not None and end[0] == day:
            events.append(CalendarEvent(date=day, start_minute=minutes, end_minute=end[1]))
    return events


def format_minute(minute: int) -> str:
    return f"{minute // MINUTES_PER_HOUR:02d}:{minute % MINUTES_PER_HOUR:02d}"


def _is_weekend(day: str) -> bool:
    return date_type.fromisoformat(day).weekday() >= FIRST_WEEKEND_DAY


def busy_slots_on(events: list[CalendarEvent], day: str) -> list[TimeSlot]:
    same_day = sorted(
        (event for event in events if event.date == day), key=lambda e: e.start_minute
    )
    return [
        TimeSlot(start=format_minute(event.start_minute), end=format_minute(event.end_minute))
        for event in same_day
    ]


def free_slots_on(events: list[CalendarEvent], day: str, duration_minutes: int) -> list[TimeSlot]:
    if _is_weekend(day):
        return []
    busy = [event for event in events if event.date == day]
    slots: list[TimeSlot] = []
    start = WORK_START
    while start + duration_minutes <= WORK_END and len(slots) < MAX_FREE_SLOTS:
        end = start + duration_minutes
        if not any(start < event.end_minute and end > event.start_minute for event in busy):
            slots.append(TimeSlot(start=format_minute(start), end=format_minute(end)))
        start += SLOT_STEP_MINUTES
    return slots
