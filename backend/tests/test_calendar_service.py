from datetime import date
from pathlib import Path

from email_agent.services.calendar_service import CalendarService


def test_a_past_date_is_flagged_and_has_no_slots(tmp_path: Path) -> None:
    tmp_path.joinpath("calendar.ics").write_text("BEGIN:VCALENDAR\nEND:VCALENDAR\n")
    service = CalendarService(str(tmp_path))
    service.pin_today(date(2026, 12, 18))
    found = service.availability("2026-12-14", 30)
    assert found.is_past is True
    assert found.free_slots == []


def test_today_and_later_dates_are_open(tmp_path: Path) -> None:
    tmp_path.joinpath("calendar.ics").write_text("BEGIN:VCALENDAR\nEND:VCALENDAR\n")
    service = CalendarService(str(tmp_path))
    service.pin_today(date(2026, 12, 14))
    assert service.availability("2026-12-14", 30).is_past is False
