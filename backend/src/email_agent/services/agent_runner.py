import logging

from email_agent.config import Settings
from email_agent.constants.enums import (
    AgentTask,
    AuditAction,
    AuditActor,
    RunStatus,
)
from email_agent.constants.grounding import (
    NO_DATA_REASON,
    GroundingKind,
)
from email_agent.constants.limits import (
    ACT_RETRIES,
    CLASSIFY_RETRIES,
    ESCALATION_CATEGORIES,
    MAX_BLOCKED_BEFORE_ESCALATION,
    SUBJECT_MAX_LENGTH,
)
from email_agent.exceptions import AppException
from email_agent.models.agent import (
    Classification,
    DraftAction,
    DraftContent,
    RunState,
)
from email_agent.models.domain import RunRow
from email_agent.repositories.attachments import AttachmentsRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.services.agent_actions import describe_action
from email_agent.services.agent_model import AgentModel, AskRequest, Parsed
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.auto_reply_service import AutoReplyService
from email_agent.services.call_request_step import CallRequestStep
from email_agent.services.draft_checker import CheckedDraft, DraftChecker
from email_agent.services.escalation_step import EscalationStep
from email_agent.services.grounding_guard import GroundingGuard
from email_agent.services.order_number_step import OrderNumberStep
from email_agent.services.policy_service import PolicyService
from email_agent.services.reference_step import ReferenceStep
from email_agent.services.run_context import (
    BLOCKED_REASON,
    POLICY_REASON,
    STEP_LIMIT_REASON,
    UNEXPECTED_FAILURE,
    RunContext,
)
from email_agent.services.scenario_step import ScenarioStep
from email_agent.services.sources_step import SourcesStep
from email_agent.services.thread_step import ThreadStep
from email_agent.services.tool_step import ToolStep
from email_agent.utils.action_parser import parse_classification
from email_agent.utils.email_masker import mask_email
from email_agent.utils.greeting import align_greeting, strip_greeting, thread_has_reply
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.language_guard import guard_language
from email_agent.utils.prompt_builder import (
    ActPromptInput,
    build_act_prompt,
    build_classify_prompt,
)
from email_agent.utils.quoted_text import strip_quoted
from email_agent.utils.reply_subject import reply_subject
from email_agent.utils.sign_off import apply_sign_off
from email_agent.utils.vague_promise import soften_promises

logger = logging.getLogger(__name__)


class AgentRunner:
    def __init__(
        self,
        emails: EmailsRepository,
        runs: RunsRepository,
        drafts: DraftsRepository,
        attachments: AttachmentsRepository,
        recorder: AgentRecorder,
        model: AgentModel,
        tool_step: ToolStep,
        escalation: EscalationStep,
        checker: DraftChecker,
        scenario_step: ScenarioStep,
        reference_step: ReferenceStep,
        sources_step: SourcesStep,
        auto_reply: AutoReplyService,
        guard: GroundingGuard,
        thread_step: ThreadStep,
        order_number_step: OrderNumberStep,
        call_request_step: CallRequestStep,
        policy: PolicyService,
        settings: Settings,
    ) -> None:
        self._guard = guard
        self._policy = policy
        self._thread_step = thread_step
        self._order_number_step = order_number_step
        self._call_request = call_request_step
        self._auto_reply = auto_reply
        self._scenario_step = scenario_step
        self._reference_step = reference_step
        self._sources_step = sources_step
        self._emails = emails
        self._runs = runs
        self._drafts = drafts
        self._attachments = attachments
        self._recorder = recorder
        self._model = model
        self._tool_step = tool_step
        self._escalation = escalation
        self._checker = checker
        self._settings = settings

    async def execute(self, run: RunRow) -> None:
        email = await self._emails.find_by_id(run.email_id)
        if email is None:
            await self._runs.finish(run.id, RunStatus.FAILED, 0, 0.0, "Email was deleted")
            return
        files = await self._attachments.list_for_email(email.id)
        fresh = email.model_copy(update={"body": strip_quoted(email.body)})
        masked, _ = mask_email(fresh, files, enabled=self._settings.PII_MASKING_ENABLED)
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
            await self._escalation.escalate(context, AuditActor.SYSTEM, POLICY_REASON)
            return
        fetched = await self._scenario_step.fetch(context.run, context.email, classification)
        context.state.observations.extend(
            [
                *fetched,
                *await self._reference_step.fetch(context.run),
                *await self._sources_step.fetch(context.run, context.email),
                *await self._thread_step.fetch(context.run, context.email),
            ]
        )
        asked = await self._order_number_step.reply_if_missing(
            context, classification.category, classification.language
        )
        if asked is not None:
            await self._finish_with_draft(context, classification.language, asked, checked=False)
            return
        await self._act_loop(context, await self._policy.localized(classification))

    async def _classify(self, context: RunContext) -> Classification:
        def parse(text: str) -> Parsed[Classification]:
            result = guard_language(parse_classification(text), context.masked.body)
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
                    policy=await self._policy.prompt(),
                    strict_facts=(await self._policy.current()).strict_facts,
                    reply_text=context.run.reply_text,
                )
            )
            action = await self._model.ask(
                context.state, AskRequest(AgentTask.ACT, prompt, ACT_RETRIES), describe_action
            )
            if isinstance(action, DraftAction):
                await self._deliver(context, classification.language, action.draft)
                return
            if steps_left <= 0:
                await self._escalation.escalate(context, AuditActor.AGENT, STEP_LIMIT_REASON)
                return
            if await self._tool_step.handle(context, action):
                return
            if context.state.blocked >= MAX_BLOCKED_BEFORE_ESCALATION:
                await self._escalation.escalate(context, AuditActor.SYSTEM, BLOCKED_REASON)
                return
            used += 1

    async def _deliver(self, context: RunContext, language: str, content: DraftContent) -> None:
        verdict = await self._guard.judge(context, language)
        if verdict.kind is GroundingKind.ESCALATE:
            await self._escalation.finish(context, AuditActor.SYSTEM, NO_DATA_REASON)
            return
        await self._finish_with_draft(context, language, verdict.draft or content)

    async def _finish_with_draft(
        self, context: RunContext, language: str, content: DraftContent, checked: bool = True
    ) -> None:
        replaced = await self._call_request.replace_if_unbooked(context, language, content)
        if checked and replaced is not None:
            content = replaced
            checked = False
        policy = await self._policy.current()
        verified = (
            await self._checker.check(context, language, content, policy.strict_facts)
            if checked
            else CheckedDraft(content, None)
        )
        subject = reply_subject(context.email.subject, SUBJECT_MAX_LENGTH)
        sign_off = policy.sign_off
        text = align_greeting(verified.content.body, language)
        if thread_has_reply(context.state.observations):
            text = strip_greeting(text)
        body = apply_sign_off(soften_promises(text), sign_off)
        draft = await self._drafts.create(context.run.id, subject, body)
        await self._recorder.log(
            context.run.id, AuditActor.AGENT, AuditAction.DRAFT_CREATED, {"draftId": str(draft.id)}
        )
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.COMPLETED, state.tokens, state.cost_usd, None
        )
        classified = await self._emails.find_by_id(context.email.id)
        if classified is not None:
            await self._auto_reply.after_draft(classified, draft, verified.review_reason)

    async def _fail(self, context: RunContext, error: Exception) -> None:
        reason = error.message if isinstance(error, AppException) else UNEXPECTED_FAILURE
        if not isinstance(error, AppException):
            logger.error("Agent run failed", exc_info=error)
        await self._recorder.log(
            context.run.id, AuditActor.SYSTEM, AuditAction.RUN_FAILED, {"reason": reason}
        )
        state = context.state
        await self._runs.finish(
            context.run.id, RunStatus.FAILED, state.tokens, state.cost_usd, reason
        )
