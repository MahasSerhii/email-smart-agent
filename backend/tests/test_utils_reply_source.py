from email_agent.constants.enums import StepStatus, StepType
from email_agent.constants.reply_source import ReplySource
from email_agent.models.domain import StepRow
from email_agent.utils.reply_source import reply_source


def _step(name: str, kind: StepType, output: dict[str, str | bool | int]) -> StepRow:
    return StepRow(
        seq=1,
        type=kind,
        name=name,
        status=StepStatus.OK,
        input={},
        output=output,
        tokens=0,
        duration_ms=0,
    )


def test_a_reply_after_a_data_tool_is_marked_as_using_data() -> None:
    steps = [_step("lookup_order", StepType.TOOL, {"found": True})]
    assert reply_source(steps) is ReplySource.MODEL_WITH_DATA


def test_a_reply_without_any_tool_comes_from_the_model_alone() -> None:
    assert reply_source([_step("classify", StepType.LLM, {})]) is ReplySource.MODEL


def test_the_holding_text_is_marked_as_a_fallback() -> None:
    steps = [
        _step("lookup_order", StepType.TOOL, {"found": False}),
        _step("check_data", StepType.TOOL, {"grounded": False, "action": "hold"}),
    ]
    assert reply_source(steps) is ReplySource.FALLBACK
