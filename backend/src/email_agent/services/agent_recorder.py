from uuid import UUID

from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType
from email_agent.models.domain import NewStep
from email_agent.models.json_types import JsonObject
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.runs import RunsRepository


class AgentRecorder:
    def __init__(self, runs: RunsRepository, audit: AuditRepository) -> None:
        self._runs = runs
        self._audit = audit

    async def tool_error(
        self, run_id: UUID, tool: str, args: JsonObject, reason: str, duration_ms: int
    ) -> None:
        await self.step(
            run_id, StepType.TOOL, tool, StepStatus.ERROR, args, {"reason": reason}, 0, duration_ms
        )

    async def step(
        self,
        run_id: UUID,
        step_type: StepType,
        name: str,
        status: StepStatus,
        input_data: JsonObject,
        output: JsonObject,
        tokens: int = 0,
        duration_ms: int = 0,
    ) -> None:
        await self._runs.add_step(
            NewStep(
                run_id=run_id,
                type=step_type,
                name=name,
                status=status,
                input=input_data,
                output=output,
                tokens=tokens,
                duration_ms=duration_ms,
            )
        )

    async def log(
        self,
        run_id: UUID,
        actor: AuditActor,
        action: AuditAction,
        payload: JsonObject | None = None,
    ) -> None:
        await self._audit.add(run_id, actor, action, payload or {})
