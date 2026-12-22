import re
from dataclasses import dataclass

from email_agent.constants.enums import ToolName
from email_agent.providers.fake_replies import ReplyPack

OBSERVATION_LINE = re.compile(r"^\d+\.\s+(\S+)\s+(ok|failed):\s*(.*)$", re.MULTILINE)
SLOT = re.compile(r'"start": ?"(\d\d:\d\d)", ?"end": ?"(\d\d:\d\d)"')
MAX_LISTED_SLOTS = 3
ARTICLE_CHARS = 220


@dataclass(frozen=True)
class ParsedObservation:
    tool: str
    ok: bool
    summary: str


def parse_observations(section: str) -> list[ParsedObservation]:
    return [
        ParsedObservation(tool=tool, ok=state == "ok", summary=summary)
        for tool, state, summary in OBSERVATION_LINE.findall(section)
    ]


def _field(summary: str, name: str) -> str | None:
    match = re.search(f'"{name}": ?"([^"]*)"', summary)
    return match.group(1) if match else None


def _order(summary: str, pack: ReplyPack) -> str:
    if re.search(r'"found": ?false', summary):
        return pack.order_missing
    tracking = _field(summary, "trackingNumber") or _field(summary, "tracking")
    return pack.order_status.format(
        id=_field(summary, "orderId") or _field(summary, "order_id") or "",
        status=_field(summary, "status") or "",
        tracking=f" {tracking}" if tracking else "",
    )


def _slots(summary: str, pack: ReplyPack) -> str:
    free_part = summary.split('"freeSlots"', 1)[-1]
    found = [f"{start}-{end}" for start, end in SLOT.findall(free_part)[:MAX_LISTED_SLOTS]]
    return pack.slots.format(slots=", ".join(found)) if found else pack.no_slots


def _article(summary: str, pack: ReplyPack) -> str | None:
    snippet = _field(summary, "snippet")
    return pack.article.format(text=snippet[:ARTICLE_CHARS]) if snippet else None


def describe_observation(item: ParsedObservation, pack: ReplyPack) -> str | None:
    if not item.ok:
        return None
    match item.tool:
        case ToolName.LOOKUP_ORDER:
            return _order(item.summary, pack)
        case ToolName.CHECK_CALENDAR:
            return _slots(item.summary, pack)
        case ToolName.SEARCH_KNOWLEDGE_BASE:
            return _article(item.summary, pack)
        case _:
            return None
