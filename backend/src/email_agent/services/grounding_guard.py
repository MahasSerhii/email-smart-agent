from dataclasses import dataclass

from email_agent.constants.enums import StepStatus, StepType
from email_agent.constants.grounding import CHECK_STEP_NAME, GroundingKind
from email_agent.models.agent import DraftContent
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.reply_rules_service import ReplyRulesService
from email_agent.services.run_context import RunContext
from email_agent.utils.grounding import evidence_instruction, has_evidence, holding_content


@dataclass(frozen=True)
class GroundingVerdict:
    kind: GroundingKind
    draft: DraftContent | None = None


class GroundingGuard:
    def __init__(self, rules: ReplyRulesService, recorder: AgentRecorder) -> None:
        self._rules = rules
        self._recorder = recorder

    async def judge(self, context: RunContext, language: str) -> GroundingVerdict:
        rules = await self._rules.current()
        state = context.state
        if not rules.require_data or has_evidence(
            state.observations, evidence_instruction(context.run)
        ):
            return GroundingVerdict(GroundingKind.GROUNDED)
        kind = GroundingKind.HOLD if rules.holding_reply else GroundingKind.ESCALATE
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            CHECK_STEP_NAME,
            StepStatus.OK,
            {"observations": len(state.observations)},
            {"grounded": False, "action": kind},
        )
        if kind is GroundingKind.HOLD:
            return GroundingVerdict(
                kind, holding_content(language, context.email.subject, context.email.sender)
            )
        return GroundingVerdict(kind)
