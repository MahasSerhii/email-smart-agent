from email_agent.constants.enums import Locale, StepStatus, StepType
from email_agent.constants.grounding import CALL_REQUEST_STEP
from email_agent.models.agent import DraftContent
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.order_lookup import OrderLookup
from email_agent.services.run_context import RunContext
from email_agent.utils.call_request import asks_for_call, has_booked_time
from email_agent.utils.eml_parser import parse_sender
from email_agent.utils.grounding import call_request_content, locale_of
from email_agent.utils.order_line import order_status_line
from email_agent.utils.order_number import ORDER_NUMBER


class CallRequestStep:
    def __init__(self, recorder: AgentRecorder, orders: OrderLookup) -> None:
        self._recorder = recorder
        self._orders = orders

    async def replace_if_unbooked(
        self, context: RunContext, language: str, draft: DraftContent
    ) -> DraftContent | None:
        email = context.email
        if not asks_for_call(f"{email.subject}\n{email.body}") or has_booked_time(draft.body):
            return None
        line = await self._order_line(context, locale_of(language))
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            CALL_REQUEST_STEP,
            StepStatus.OK,
            {"asked": True},
            {"replaced": True, "orderLine": bool(line)},
        )
        return call_request_content(language, email.subject, email.sender, line)

    async def _order_line(self, context: RunContext, locale: Locale) -> str:
        email = context.email
        match = ORDER_NUMBER.search(f"{email.subject}\n{email.body}")
        if match is None:
            return ""
        sender = parse_sender(email.sender)[1]
        found = await self._orders.find(email.owner_id, sender, match.group(0))
        return order_status_line(locale, found)
