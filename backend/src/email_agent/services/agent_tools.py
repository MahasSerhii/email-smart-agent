from uuid import UUID

from email_agent.constants.enums import ToolName
from email_agent.models.agent import (
    CheckCalendarArgs,
    EscalateArgs,
    LookupOrderArgs,
    SearchKnowledgeBaseArgs,
    ToolCall,
    ToolOutcome,
)
from email_agent.models.json_types import JsonObject
from email_agent.services.calendar_service import CalendarService
from email_agent.services.kb_service import KbService
from email_agent.services.order_lookup import OrderLookup

PAST_DATE_NOTE = (
    "This date is in the past, so nothing can be booked. Do not offer it; "
    "ask the customer for a new date."
)


class AgentTools:
    def __init__(self, kb: KbService, calendar: CalendarService, orders: OrderLookup) -> None:
        self._kb = kb
        self._calendar = calendar
        self._orders = orders

    async def execute(self, call: ToolCall, owner_id: UUID, sender: str) -> ToolOutcome:
        match call.tool:
            case ToolName.SEARCH_KNOWLEDGE_BASE:
                return await self._search(call.args)
            case ToolName.CHECK_CALENDAR:
                return self._check_calendar(call.args)
            case ToolName.LOOKUP_ORDER:
                return await self._lookup_order(call.args, owner_id, sender)
            case ToolName.ESCALATE_TO_HUMAN:
                return self._escalate(call.args)

    async def _search(self, args: JsonObject) -> ToolOutcome:
        parsed = SearchKnowledgeBaseArgs.model_validate(args)
        hits = await self._kb.search(parsed.query)
        return ToolOutcome(
            output={
                "query": parsed.query,
                "hits": [
                    {"slug": hit.slug, "title": hit.title, "snippet": hit.snippet} for hit in hits
                ],
            }
        )

    def _check_calendar(self, args: JsonObject) -> ToolOutcome:
        parsed = CheckCalendarArgs.model_validate(args)
        found = self._calendar.availability(parsed.date, parsed.durationMinutes)
        output: JsonObject = {
            "date": parsed.date,
            "durationMinutes": parsed.durationMinutes,
            "busy": [{"start": slot.start, "end": slot.end} for slot in found.busy],
            "freeSlots": [{"start": slot.start, "end": slot.end} for slot in found.free_slots],
        }
        if found.is_past:
            output["inPast"] = True
            output["note"] = PAST_DATE_NOTE
        return ToolOutcome(output=output)

    async def _lookup_order(self, args: JsonObject, owner_id: UUID, sender: str) -> ToolOutcome:
        parsed = LookupOrderArgs.model_validate(args)
        return ToolOutcome(output=await self._orders.find(owner_id, sender, parsed.orderId))

    def _escalate(self, args: JsonObject) -> ToolOutcome:
        parsed = EscalateArgs.model_validate(args)
        return ToolOutcome(
            output={"escalated": True, "reason": parsed.reason}, escalation=parsed.reason
        )
