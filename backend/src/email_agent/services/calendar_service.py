from dataclasses import dataclass
from datetime import date
from pathlib import Path

from email_agent.constants.limits import CALENDAR_FILE
from email_agent.models.agent import CalendarEvent, TimeSlot
from email_agent.utils.calendar_util import busy_slots_on, free_slots_on, parse_ics


@dataclass(frozen=True)
class Availability:
    busy: list[TimeSlot]
    free_slots: list[TimeSlot]
    is_past: bool = False


class CalendarService:
    def __init__(self, data_dir: str) -> None:
        self._path = Path(data_dir, CALENDAR_FILE)
        self._events: list[CalendarEvent] | None = None
        self._pinned: date | None = None

    def pin_today(self, day: date) -> None:
        self._pinned = day

    def today(self) -> date:
        return self._pinned or date.today()

    def availability(self, day: str, duration_minutes: int) -> Availability:
        if date.fromisoformat(day) < self.today():
            return Availability(busy=[], free_slots=[], is_past=True)
        events = self._load()
        return Availability(
            busy=busy_slots_on(events, day),
            free_slots=free_slots_on(events, day, duration_minutes),
        )

    def _load(self) -> list[CalendarEvent]:
        if self._events is None:
            self._events = parse_ics(self._path.read_text(encoding="utf-8"))
        return self._events
