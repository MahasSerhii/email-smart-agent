from email_agent.constants.enums import (
    AuditAction,
    AuditActor,
    RunStatus,
    StepStatus,
    StepType,
    ToolName,
)
from email_agent.repositories.runs import RunsRepository
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.run_context import RunContext


class EscalationStep:
    def __init__(self, runs: RunsRepository, recorder: AgentRecorder) -> None:
        self._runs = runs
        self._recorder = recorder

    async def escalate(self, context: RunContext, actor: AuditActor, reason: str) -> None:
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            ToolName.ESCALATE_TO_HUMAN,
            StepStatus.OK,
            {"reason": reason},
            {"escalated": True, "reason": reason},
        )
        await self.finish(context, actor, reason)

    async def finish(self, context: RunContext, actor: AuditActor, reason: str) -> None:
        await self._recorder.log(context.run.id, actor, AuditAction.ESCALATED, {"reason": reason})
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.ESCALATED, state.tokens, state.cost_usd, reason
        )
