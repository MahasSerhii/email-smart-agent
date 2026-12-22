from email_agent.constants.enums import StepStatus, StepType
from email_agent.constants.grounding import (
    ASK_ORDER_NUMBER_STEP,
    CALL_REQUEST_STEP,
    CHECK_STEP_NAME,
    OUTPUT_CHECK_STEP,
    GroundingKind,
)
from email_agent.constants.limits import SOURCE_STEP_PREFIX
from email_agent.constants.reply_source import ReplySource
from email_agent.models.domain import StepRow
from email_agent.utils.grounding import output_is_empty

DATA_TOOLS = frozenset({"search_knowledge_base", "lookup_order", "check_calendar"})


def _is_data(step: StepRow) -> bool:
    if step.name.startswith(SOURCE_STEP_PREFIX):
        return True
    return step.name in DATA_TOOLS and not output_is_empty(step.name, step.output)


def reply_source(steps: list[StepRow]) -> ReplySource:
    if any(step.name in {ASK_ORDER_NUMBER_STEP, CALL_REQUEST_STEP} for step in steps):
        return ReplySource.TEMPLATE
    for step in steps:
        if step.name == CHECK_STEP_NAME and step.output.get("action") == GroundingKind.HOLD:
            return ReplySource.FALLBACK
        if step.name == OUTPUT_CHECK_STEP and step.output.get("passed") is False:
            return ReplySource.FALLBACK
    for step in steps:
        if step.type is StepType.TOOL and step.status is StepStatus.OK and _is_data(step):
            return ReplySource.MODEL_WITH_DATA
    return ReplySource.MODEL
