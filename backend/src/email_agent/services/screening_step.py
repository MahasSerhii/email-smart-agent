from email_agent.constants.enums import AuditAction, AuditActor, RunStatus, StepStatus, StepType
from email_agent.constants.instruction import InstructionSource
from email_agent.constants.screening import SCREENING_STEP_NAME
from email_agent.models.domain import RunRow
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.policy_service import PolicyService


class ScreeningStep:
    def __init__(
        self,
        policy: PolicyService,
        emails: EmailsRepository,
        runs: RunsRepository,
        recorder: AgentRecorder,
    ) -> None:
        self._policy = policy
        self._emails = emails
        self._runs = runs
        self._recorder = recorder

    async def ignored(self, run: RunRow) -> bool:
        if run.instruction_source is InstructionSource.REVIEWER:
            return False
        email = await self._emails.find_by_id(run.email_id)
        if email is None:
            return False
        reason = await self._policy.ignore_reason(email)
        if reason is None:
            return False
        await self._recorder.step(
            run.id,
            StepType.TOOL,
            SCREENING_STEP_NAME,
            StepStatus.OK,
            {"sender": email.sender, "subject": email.subject},
            {"decision": "ignored", "reason": reason},
        )
        await self._recorder.log(
            run.id, AuditActor.SYSTEM, AuditAction.EMAIL_IGNORED, {"reason": reason}
        )
        await self._runs.finish(run.id, RunStatus.ESCALATED, 0, 0.0, reason)
        return True
