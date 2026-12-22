from email_agent.constants.enums import EmailCategory, StepStatus, StepType
from email_agent.constants.grounding import ASK_ORDER_NUMBER_STEP
from email_agent.constants.thread import THREAD_STEP_NAME
from email_agent.models.agent import DraftContent
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.run_context import RunContext
from email_agent.utils.grounding import order_number_content
from email_agent.utils.order_number import mentions_order_number


class OrderNumberStep:
    def __init__(self, recorder: AgentRecorder) -> None:
        self._recorder = recorder

    async def reply_if_missing(
        self, context: RunContext, category: EmailCategory, language: str
    ) -> DraftContent | None:
        if category is not EmailCategory.ORDER_STATUS:
            return None
        history = "\n".join(
            item.summary for item in context.state.observations if item.tool == THREAD_STEP_NAME
        )
        attached = "\n".join(item.text for item in context.masked.attachments)
        text = f"{context.email.subject}\n{context.email.body}\n{attached}\n{history}"
        if mentions_order_number(text):
            return None
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            ASK_ORDER_NUMBER_STEP,
            StepStatus.OK,
            {"category": str(category)},
            {"asked": True},
        )
        return order_number_content(language, context.email.subject, context.email.sender)
