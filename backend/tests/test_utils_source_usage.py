from email_agent.constants.enums import SourceKind, StepStatus, StepType
from email_agent.models.domain import StepRow
from email_agent.utils.source_usage import used_sources

ID = "0b88594d-6b96-454e-8eab-4b0f2c7a1c11"


def _step(
    name: str, source_id: object, kind: object, status: StepStatus = StepStatus.OK
) -> StepRow:
    return StepRow(
        seq=1,
        type=StepType.TOOL,
        name=name,
        status=status,
        input={"sourceId": source_id},
        output={"kind": kind},
        tokens=0,
        duration_ms=0,
    )


def test_only_source_steps_are_listed() -> None:
    steps = [_step("Source: Price list", ID, "spreadsheet"), _step("lookup_order", ID, "x")]
    found = used_sources(steps)
    assert [(item.name, item.kind) for item in found] == [("Price list", SourceKind.SPREADSHEET)]


def test_broken_or_failed_steps_are_skipped() -> None:
    steps = [
        _step("Source: A", "not-a-uuid", "document"),
        _step("Source: B", ID, "unknown-kind"),
        _step("Source: C", 5, "document"),
        _step("Source: D", ID, "document", StepStatus.ERROR),
    ]
    assert used_sources(steps) == []
