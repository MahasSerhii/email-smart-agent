from dataclasses import dataclass
from datetime import UTC, datetime

from email_agent.constants.enums import StepStatus, StepType
from email_agent.constants.grounding import OUTPUT_CHECK_STEP
from email_agent.models.agent import DraftContent
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.run_context import RunContext
from email_agent.utils.draft_check import check_draft
from email_agent.utils.draft_repair import repair_draft
from email_agent.utils.grounding import evidence_instruction, holding_content
from email_agent.utils.language_guard import WRONG_SCRIPT, script_matches
from email_agent.utils.latin_language import WRONG_LANGUAGE, language_matches
from email_agent.utils.review_gate import review_reason


@dataclass(frozen=True)
class CheckedDraft:
    content: DraftContent
    review_reason: str | None


class DraftChecker:
    def __init__(self, recorder: AgentRecorder) -> None:
        self._recorder = recorder

    async def check(
        self,
        context: RunContext,
        language: str,
        content: DraftContent,
        strict_facts: bool = True,
    ) -> CheckedDraft:
        observations = context.state.observations
        evidence = "\n".join(
            [item.summary[: item.max_chars] for item in observations if item.ok]
            + [evidence_instruction(context.run) or ""]
        )
        echo = f"{context.email.subject}\n{context.email.body}"
        today = datetime.now(UTC).date()
        problems = check_draft(
            f"{content.subject}\n{content.body}", evidence, echo, today, strict_facts
        )
        if not script_matches(language, content.body):
            problems.append(WRONG_SCRIPT)
        if not language_matches(language, content.body):
            problems.append(WRONG_LANGUAGE)
        if not problems:
            return CheckedDraft(content, review_reason(observations, problems))
        repaired = (
            None
            if {WRONG_SCRIPT, WRONG_LANGUAGE} & set(problems)
            else repair_draft(content.body, evidence, echo, today, strict_facts)
        )
        if repaired is not None:
            await self._recorder.step(
                context.run.id,
                StepType.TOOL,
                OUTPUT_CHECK_STEP,
                StepStatus.OK,
                {"observations": len(observations)},
                {"passed": True, "repaired": True, "problems": [*problems]},
            )
            return CheckedDraft(
                DraftContent(content.subject, repaired), review_reason(observations, [])
            )
        reason = review_reason(observations, problems)
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            OUTPUT_CHECK_STEP,
            StepStatus.OK,
            {"observations": len(observations)},
            {"passed": False, "problems": [*problems]},
        )
        return CheckedDraft(
            holding_content(language, context.email.subject, context.email.sender), reason
        )
