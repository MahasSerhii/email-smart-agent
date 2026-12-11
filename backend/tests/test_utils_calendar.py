from email_agent.utils.calendar_util import (
    busy_slots_on,
    format_minute,
    free_slots_on,
    parse_ics,
)

ICS = """BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART:20261214T090000
DTEND:20261214T100000
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261224
END:VEVENT
END:VCALENDAR
"""


def test_parses_timed_and_all_day_events() -> None:
    events = parse_ics(ICS)
    assert len(events) == 2
    assert events[0].start_minute == 540
    assert events[1].date == "2026-12-24"


def test_format_minute() -> None:
    assert format_minute(545) == "09:05"


def test_busy_slots_are_sorted() -> None:
    assert [slot.start for slot in busy_slots_on(parse_ics(ICS), "2026-12-14")] == ["09:00"]


def test_free_slots_skip_busy_time() -> None:
    slots = free_slots_on(parse_ics(ICS), "2026-12-14", 30)
    assert slots[0].start == "10:00"
    assert len(slots) == 5


def test_weekend_has_no_slots() -> None:
    assert free_slots_on([], "2026-12-12", 30) == []


def test_all_day_event_blocks_the_day() -> None:
    assert free_slots_on(parse_ics(ICS), "2026-12-24", 30) == []
