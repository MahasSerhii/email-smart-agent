import json
import logging
import time
from dataclasses import dataclass

from email_agent.config import Settings
from email_agent.constants.enums import (
    AgentTask,
    AuditAction,
    AuditActor,
    RunStatus,
    StepStatus,
    StepType,
    ToolName,
)
from email_agent.constants.limits import (
    ACT_RETRIES,
    CLASSIFY_RETRIES,
    ESCALATION_CATEGORIES,
    MAX_BLOCKED_BEFORE_ESCALATION,
    MILLISECONDS_PER_SECOND,
    OBSERVATION_MAX_CHARS,
)
from email_agent.exceptions import AppException, ToolFailedError
from email_agent.models.agent import (
    AgentAction,
    Classification,
    DraftAction,
    DraftContent,
    Observation,
    RunState,
    ToolAction,
    ToolCall,
)
from email_agent.models.domain import EmailRow, RunRow
from email_agent.models.json_types import JsonObject
from email_agent.repositories.attachments import AttachmentsRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.services.agent_model import AgentModel, AskRequest, Parsed
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.agent_tools import AgentTools
from email_agent.services.reference_step import ReferenceStep
from email_agent.services.scenario_step import ScenarioStep
from email_agent.utils.action_parser import parse_action, parse_classification
from email_agent.utils.email_masker import mask_email
from email_agent.utils.guardrails import VerdictKind, evaluate_tool_request
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.prompt_builder import (
    ActPromptInput,
    MaskedEmail,
    build_act_prompt,
    build_classify_prompt,
)
from email_agent.utils.text_util import truncate

logger = logging.getLogger(__name__)

POLICY_REASON = "This topic needs a person: legal, medical and payment emails are never drafted."
STEP_LIMIT_REASON = "The agent used all its tool calls without reaching a draft."
BLOCKED_REASON = "The email led the agent to ask for forbidden actions repeatedly."
UNEXPECTED_FAILURE = "The agent failed unexpectedly"
TOOL_FAILED_FALLBACK = "Tool failed"


@dataclass(frozen=True)
class RunContext:
    run: RunRow
    email: EmailRow
    masked: MaskedEmail
    state: RunState


class AgentRunner:
    def __init__(
        self,
        emails: EmailsRepository,
        runs: RunsRepository,
        drafts: DraftsRepository,
        attachments: AttachmentsRepository,
        recorder: AgentRecorder,
        model: AgentModel,
        tools: AgentTools,
        scenario_step: ScenarioStep,
        reference_step: ReferenceStep,
        settings: Settings,
    ) -> None:
        self._scenario_step = scenario_step
        self._reference_step = reference_step
        self._emails = emails
        self._runs = runs
        self._drafts = drafts
        self._attachments = attachments
        self._recorder = recorder
        self._model = model
        self._tools = tools
        self._settings = settings

    async def execute(self, run: RunRow) -> None:
        email = await self._emails.find_by_id(run.email_id)
        if email is None:
            await self._runs.finish(run.id, RunStatus.FAILED, 0, 0.0, "Email was deleted")
            return
        files = await self._attachments.list_for_email(email.id)
        masked, count = mask_email(email, files, enabled=self._settings.PII_MASKING_ENABLED)
        if count:
            logger.info("pii_masked email=%s count=%s", email.id, count)
        context = RunContext(run, email, masked, RunState(run_id=run.id))
        try:
            await self._process(context)
        except Exception as error:
            await self._fail(context, error)

    async def _process(self, context: RunContext) -> None:
        run_id = context.run.id
        await self._recorder.log(
            run_id, AuditActor.SYSTEM, AuditAction.RUN_STARTED, {"emailId": str(context.email.id)}
        )
        attached = "\n".join(item.text for item in context.masked.attachments)
        injection = detect_injection(f"{context.email.subject}\n{context.email.body}\n{attached}")
        if injection:
            await self._recorder.log(run_id, AuditActor.SYSTEM, AuditAction.INJECTION_SUSPECTED)
        classification = await self._classify(context)
        await self._emails.save_classification(context.email.id, classification, injection)
        if classification.category in ESCALATION_CATEGORIES:
            await self._escalate(context, AuditActor.SYSTEM, POLICY_REASON)
            return
        fetched = await self._scenario_step.fetch(context.run, context.email, classification)
        context.state.observations.extend(
            [*fetched, *await self._reference_step.fetch(context.run)]
        )
        await self._act_loop(context, classification)

    async def _classify(self, context: RunContext) -> Classification:
        def parse(text: str) -> Parsed[Classification]:
            result = parse_classification(text)
            return Parsed(result, {**result.model_dump(mode="json")})

        request = AskRequest(
            AgentTask.CLASSIFY, build_classify_prompt(context.masked), CLASSIFY_RETRIES
        )
        return await self._model.ask(context.state, request, parse)

    async def _act_loop(self, context: RunContext, classification: Classification) -> None:
        used = 0
        while True:
            steps_left = self._settings.AGENT_MAX_STEPS - used
            prompt = build_act_prompt(
                ActPromptInput(
                    email=context.masked,
                    classification=classification,
                    tone=context.run.tone,
                    tone_guide=context.run.tone_guide,
                    instruction=context.run.instruction,
                    observations=context.state.observations,
                    steps_left=steps_left,
                )
            )
            action = await self._model.ask(
                context.state, AskRequest(AgentTask.ACT, prompt, ACT_RETRIES), _describe_action
            )
            if isinstance(action, DraftAction):
                await self._finish_with_draft(context, action.draft)
                return
            if steps_left <= 0:
                await self._escalate(context, AuditActor.AGENT, STEP_LIMIT_REASON)
                return
            if await self._handle_tool(context, action):
                return
            if context.state.blocked >= MAX_BLOCKED_BEFORE_ESCALATION:
                await self._escalate(context, AuditActor.SYSTEM, BLOCKED_REASON)
                return
            used += 1

    async def _handle_tool(self, context: RunContext, action: ToolAction) -> bool:
        run_id = context.run.id
        verdict = evaluate_tool_request(action.tool_name, action.args)
        if verdict.kind is not VerdictKind.ALLOWED or verdict.call is None:
            forbidden = verdict.kind is VerdictKind.FORBIDDEN
            if forbidden:
                context.state.blocked += 1
            await self._recorder.step(
                run_id,
                StepType.TOOL,
                action.tool_name,
                StepStatus.BLOCKED if forbidden else StepStatus.ERROR,
                action.args,
                {"reason": verdict.reason},
            )
            if forbidden:
                await self._recorder.log(
                    run_id,
                    AuditActor.SYSTEM,
                    AuditAction.TOOL_BLOCKED,
                    {"tool": action.tool_name, "reason": verdict.reason},
                )
            context.state.observations.append(Observation(action.tool_name, False, verdict.reason))
            return False
        return await self._run_tool(context, verdict.call)

    async def _run_tool(self, context: RunContext, call: ToolCall) -> bool:
        run_id = context.run.id
        started = time.monotonic()
        try:
            outcome = await self._tools.execute(call)
        except ToolFailedError as error:
            await self._record_tool_error(context, call, started, error.message)
            return False
        except Exception:
            logger.exception("Tool %s crashed", call.tool)
            await self._record_tool_error(context, call, started, TOOL_FAILED_FALLBACK)
            return False
        duration = int((time.monotonic() - started) * MILLISECONDS_PER_SECOND)
        await self._recorder.step(
            run_id, StepType.TOOL, call.tool, StepStatus.OK, call.args, outcome.output, 0, duration
        )
        await self._recorder.log(
            run_id, AuditActor.AGENT, AuditAction.TOOL_CALL, {"tool": call.tool}
        )
        if outcome.escalation is not None:
            await self._finish_escalation(context, AuditActor.AGENT, outcome.escalation)
            return True
        summary = truncate(_compact(outcome.output), OBSERVATION_MAX_CHARS)
        context.state.observations.append(Observation(call.tool, True, summary))
        return False

    async def _record_tool_error(
        self, context: RunContext, call: ToolCall, started: float, reason: str
    ) -> None:
        duration = int((time.monotonic() - started) * MILLISECONDS_PER_SECOND)
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            call.tool,
            StepStatus.ERROR,
            call.args,
            {"reason": reason},
            0,
            duration,
        )
        context.state.observations.append(Observation(call.tool, False, reason))

    async def _escalate(self, context: RunContext, actor: AuditActor, reason: str) -> None:
        await self._recorder.step(
            context.run.id,
            StepType.TOOL,
            ToolName.ESCALATE_TO_HUMAN,
            StepStatus.OK,
            {"reason": reason},
            {"escalated": True, "reason": reason},
        )
        await self._finish_escalation(context, actor, reason)

    async def _finish_escalation(self, context: RunContext, actor: AuditActor, reason: str) -> None:
        await self._recorder.log(context.run.id, actor, AuditAction.ESCALATED, {"reason": reason})
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.ESCALATED, state.tokens, state.cost_usd, reason
        )

    async def _finish_with_draft(self, context: RunContext, content: DraftContent) -> None:
        draft = await self._drafts.create(context.run.id, content.subject, content.body)
        await self._recorder.log(
            context.run.id, AuditActor.AGENT, AuditAction.DRAFT_CREATED, {"draftId": str(draft.id)}
        )
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.COMPLETED, state.tokens, state.cost_usd, None
        )

    async def _fail(self, context: RunContext, error: Exception) -> None:
        known = isinstance(error, AppException)
        if not known:
            logger.error("Agent run failed", exc_info=error)
        reason = error.message if isinstance(error, AppException) else UNEXPECTED_FAILURE
        await self._recorder.log(
            context.run.id, AuditActor.SYSTEM, AuditAction.RUN_FAILED, {"reason": reason}
        )
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.FAILED, state.tokens, state.cost_usd, reason
        )


def _compact(output: JsonObject) -> str:
    return json.dumps(output, ensure_ascii=False, separators=(",", ":"))


def _describe_action(text: str) -> Parsed[AgentAction]:
    action = parse_action(text)
    if isinstance(action, ToolAction):
        summary: JsonObject = {"action": "tool", "tool": action.tool_name, "args": action.args}
    else:
        summary = {
            "action": "draft",
            "subject": action.draft.subject,
            "bodyChars": len(action.draft.body),
        }
    return Parsed(action, summary)
