from uuid import UUID

from email_agent.constants.enums import SourceKind, StepStatus
from email_agent.constants.limits import SOURCE_STEP_PREFIX
from email_agent.models.domain import StepRow
from email_agent.models.sources import SourceUse


def used_sources(steps: list[StepRow]) -> list[SourceUse]:
    found: list[SourceUse] = []
    for step in steps:
        if step.status is not StepStatus.OK or not step.name.startswith(SOURCE_STEP_PREFIX):
            continue
        source_id, kind = step.input.get("sourceId"), step.output.get("kind")
        if not isinstance(source_id, str) or not isinstance(kind, str):
            continue
        try:
            found.append(
                SourceUse(
                    id=UUID(source_id),
                    name=step.name[len(SOURCE_STEP_PREFIX) :],
                    kind=SourceKind(kind),
                )
            )
        except ValueError:
            continue
    return found
