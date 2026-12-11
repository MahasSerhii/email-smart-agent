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
from email_agent.services.crm_client import CrmClient
from email_agent.services.kb_service import KbService


class AgentTools:
    def __init__(self, kb: KbService, calendar: CalendarService, crm: CrmClient) -> None:
        self._kb = kb
        self._calendar = calendar
        self._crm = crm

    async def execute(self, call: ToolCall) -> ToolOutcome:
        match call.tool:
            case ToolName.SEARCH_KNOWLEDGE_BASE:
                return await self._search(call.args)
            case ToolName.CHECK_CALENDAR:
                return self._check_calendar(call.args)
            case ToolName.LOOKUP_ORDER:
                return await self._lookup_order(call.args)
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
        return ToolOutcome(
            output={
                "date": parsed.date,
                "durationMinutes": parsed.durationMinutes,
                "busy": [{"start": slot.start, "end": slot.end} for slot in found.busy],
                "freeSlots": [{"start": slot.start, "end": slot.end} for slot in found.free_slots],
            }
        )

    async def _lookup_order(self, args: JsonObject) -> ToolOutcome:
        parsed = LookupOrderArgs.model_validate(args)
        order = await self._crm.get_order(parsed.orderId)
        if order is None:
            return ToolOutcome(output={"orderId": parsed.orderId, "found": False})
        return ToolOutcome(
            output={
                "found": True,
                "orderId": order.order_id,
                "status": order.status,
                "items": [{"name": item.name, "quantity": item.quantity} for item in order.items],
                "carrier": order.carrier,
                "trackingNumber": order.tracking_number,
                "estimatedDelivery": order.estimated_delivery,
            }
        )

    def _escalate(self, args: JsonObject) -> ToolOutcome:
        parsed = EscalateArgs.model_validate(args)
        return ToolOutcome(
            output={"escalated": True, "reason": parsed.reason}, escalation=parsed.reason
        )
