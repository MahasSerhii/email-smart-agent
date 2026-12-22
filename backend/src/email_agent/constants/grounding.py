from enum import StrEnum


class GroundingKind(StrEnum):
    GROUNDED = "grounded"
    HOLD = "hold"
    ESCALATE = "escalate"


CHECK_STEP_NAME = "check_data"
OUTPUT_CHECK_STEP = "output_check"
NO_DATA_REASON = (
    "No knowledge-base article, data source, order record or instruction could answer this "
    "email, so a person has to reply."
)
ASK_ORDER_NUMBER_STEP = "ask_order_number"
CALL_REQUEST_STEP = "call_request"
