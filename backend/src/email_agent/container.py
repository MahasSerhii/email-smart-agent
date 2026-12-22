import os
from dataclasses import dataclass

from email_agent.config import LlmProviderName, Settings
from email_agent.database import Database
from email_agent.models.llm import LlmProvider, ModelChoice
from email_agent.models.mail import MailClient
from email_agent.providers.fake_provider import FakeProvider
from email_agent.providers.imap_client import ImapMailClient
from email_agent.providers.ollama_provider import OllamaProvider
from email_agent.providers.openai_provider import OpenAiProvider
from email_agent.providers.recording_provider import RecordingProvider
from email_agent.providers.replay_provider import ReplayProvider
from email_agent.repositories.activity import ActivityRepository
from email_agent.repositories.app_settings import AppSettingsRepository
from email_agent.repositories.attachments import AttachmentsRepository
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.badge_settings import BadgeSettingsRepository
from email_agent.repositories.comments import CommentsRepository
from email_agent.repositories.connections import ConnectionsRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.kb import KbRepository
from email_agent.repositories.labels import LabelsRepository
from email_agent.repositories.mailboxes import MailboxesRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.outbox_attachments import OutboxAttachmentsRepository
from email_agent.repositories.overview import OverviewRepository
from email_agent.repositories.priority import PriorityRepository
from email_agent.repositories.reset import ResetRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.repositories.scenarios import ScenariosRepository
from email_agent.repositories.source_chunks import SourceChunksRepository
from email_agent.repositories.sources import SourcesRepository
from email_agent.repositories.templates import TemplatesRepository
from email_agent.repositories.thread import ThreadRepository
from email_agent.repositories.translations import TranslationsRepository
from email_agent.repositories.usage import UsageRepository
from email_agent.services.activity_service import ActivityService
from email_agent.services.agent_model import AgentModel
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.agent_runner import AgentRunner
from email_agent.services.agent_tools import AgentTools
from email_agent.services.agent_worker import AgentWorker
from email_agent.services.api_caller import ApiCaller
from email_agent.services.attachments_service import AttachmentsService
from email_agent.services.auto_reply_service import AutoReplyService
from email_agent.services.badge_settings_service import BadgeSettingsService
from email_agent.services.calendar_service import CalendarService
from email_agent.services.call_request_step import CallRequestStep
from email_agent.services.comments_service import CommentsService
from email_agent.services.connections_service import ConnectionsService
from email_agent.services.crm_client import CrmClient
from email_agent.services.demo_service import DemoService
from email_agent.services.draft_checker import DraftChecker
from email_agent.services.drafts_service import DraftsService
from email_agent.services.emails_service import EmailsService
from email_agent.services.embedder import Embedder
from email_agent.services.escalation_step import EscalationStep
from email_agent.services.forward_service import ForwardService
from email_agent.services.grounding_guard import GroundingGuard
from email_agent.services.kb_service import KbService
from email_agent.services.labels_service import LabelsService
from email_agent.services.llm_service import LlmService
from email_agent.services.mailboxes_service import MailboxesService
from email_agent.services.meta_service import MetaService
from email_agent.services.models_service import ModelsService
from email_agent.services.order_lookup import OrderLookup
from email_agent.services.order_number_step import OrderNumberStep
from email_agent.services.outbox_sender import OutboxSender
from email_agent.services.overview_service import OverviewService
from email_agent.services.page_reader import PageReader
from email_agent.services.policy_service import PolicyService
from email_agent.services.priority_service import PriorityService
from email_agent.services.reference_step import ReferenceStep
from email_agent.services.reply_rules_service import ReplyRulesService
from email_agent.services.reset_service import ResetService
from email_agent.services.scenario_step import ScenarioStep
from email_agent.services.scenarios_service import ScenariosService
from email_agent.services.screening_step import ScreeningStep
from email_agent.services.source_retriever import SourceRetriever
from email_agent.services.sources_service import SourcesService
from email_agent.services.sources_step import SourcesStep
from email_agent.services.templates_service import TemplatesService
from email_agent.services.thread_step import ThreadStep
from email_agent.services.tool_step import ToolStep
from email_agent.services.translation_service import TranslationService
from email_agent.services.usage_service import UsageService
from email_agent.services.voice_service import VoiceService

RECORD_FLAG = "LLM_RECORD"
TRUE = "true"


def create_base_provider(settings: Settings, choice: ModelChoice) -> LlmProvider:
    match settings.LLM_PROVIDER:
        case LlmProviderName.OPENAI:
            return OpenAiProvider(settings, choice)
        case LlmProviderName.OLLAMA:
            return OllamaProvider(settings, choice)
        case LlmProviderName.FAKE:
            return FakeProvider()
        case LlmProviderName.REPLAY:
            return ReplayProvider(settings.EVAL_DIR)


def create_provider(settings: Settings, choice: ModelChoice) -> LlmProvider:
    base = create_base_provider(settings, choice)
    if os.environ.get(RECORD_FLAG) == TRUE:
        return RecordingProvider(base, settings.EVAL_DIR)
    return base


@dataclass
class Container:
    settings: Settings
    db: Database
    crm: CrmClient
    kb: KbService
    llm: LlmService
    emails: EmailsService
    drafts: DraftsService
    auto_reply: AutoReplyService
    reply_rules: ReplyRulesService
    policy: PolicyService
    badge_settings: BadgeSettingsService
    reset: ResetService
    sources: SourcesService
    demo: DemoService
    calendar: CalendarService
    forward: ForwardService
    templates: TemplatesService
    labels: LabelsService
    comments: CommentsService
    attachments: AttachmentsService
    translation: TranslationService
    mailboxes: MailboxesService
    connections: ConnectionsService
    scenarios: ScenariosService
    overview: OverviewService
    meta: MetaService
    models: ModelsService
    priority: PriorityService
    usage: UsageService
    activity: ActivityService
    voice: VoiceService
    worker: AgentWorker
    sender: OutboxSender
    runner: AgentRunner

    async def start(self) -> None:
        await self.db.open()
        await self.kb.load()
        await self.models.restore()
        await self.models.check(self.settings.LLM_PROVIDER)
        self.sender.start()

    async def stop(self) -> None:
        await self.sender.stop()
        await self.worker.stop()
        await self.crm.close()
        await self.db.close()


def build_container(
    settings: Settings,
    provider: LlmProvider | None = None,
    mail_client: MailClient | None = None,
    api_caller: ApiCaller | None = None,
) -> Container:
    db = Database(settings.DATABASE_URL)
    emails_repo = EmailsRepository(db)
    runs = RunsRepository(db)
    drafts_repo = DraftsRepository(db)
    audit = AuditRepository(db)
    outbox = OutboxRepository(db)
    kb_repo = KbRepository(db)
    usage_repo = UsageRepository(db)
    mailboxes_repo = MailboxesRepository(db)
    sources_repo = SourcesRepository(db)
    labels_repo = LabelsRepository(db)
    templates = TemplatesService(TemplatesRepository(db), sources_repo, labels_repo)
    labels = LabelsService(labels_repo)
    crm = CrmClient(settings.CRM_URL)
    kb = KbService(kb_repo, settings.DATA_DIR)
    choice = ModelChoice(settings.LLM_CHAT_MODEL, settings.LLM_VISION_MODEL)
    active_provider = provider or create_provider(settings, choice)
    llm = LlmService(active_provider, usage_repo, settings, choice)
    embedder = Embedder(settings)
    models = ModelsService(
        active_provider, choice, AppSettingsRepository(db), embedder.active_model
    )
    recorder = AgentRecorder(runs, audit)
    model = AgentModel(llm, recorder, settings.AGENT_STEP_TIMEOUT_MS)
    calendar = CalendarService(settings.DATA_DIR)
    order_lookup = OrderLookup(sources_repo, crm)
    tools = AgentTools(kb, calendar, order_lookup)
    escalation = EscalationStep(runs, recorder)
    attachments_repo = AttachmentsRepository(db)
    attachments = AttachmentsService(attachments_repo, emails_repo, llm)
    mailboxes = MailboxesService(mailboxes_repo, templates)
    caller = api_caller or ApiCaller(settings)
    scenarios = ScenariosService(ScenariosRepository(db), mailboxes, emails_repo, caller, settings)
    sources_service = SourcesService(sources_repo, attachments, PageReader(caller))
    emails = EmailsService(
        emails_repo,
        runs,
        drafts_repo,
        audit,
        mailboxes_repo,
        templates,
        labels,
        attachments,
        outbox,
        settings,
    )
    connections = ConnectionsService(
        ConnectionsRepository(db),
        mailboxes,
        emails,
        emails_repo,
        mail_client or ImapMailClient(),
        settings,
    )
    drafts_service = DraftsService(drafts_repo, outbox, audit, settings, connections, scenarios)
    auto_reply = AutoReplyService(AppSettingsRepository(db), drafts_service, audit)
    reply_rules = ReplyRulesService(AppSettingsRepository(db))
    policy = PolicyService(AppSettingsRepository(db))
    runner = AgentRunner(
        emails_repo,
        runs,
        drafts_repo,
        attachments_repo,
        recorder,
        model,
        ToolStep(recorder, tools, escalation),
        escalation,
        DraftChecker(recorder),
        ScenarioStep(scenarios, recorder, settings),
        ReferenceStep(PageReader(caller), recorder, settings),
        SourcesStep(
            sources_repo,
            SourceRetriever(SourceChunksRepository(db), embedder, settings),
            recorder,
            settings,
        ),
        auto_reply,
        GroundingGuard(reply_rules, recorder),
        ThreadStep(ThreadRepository(db), recorder, settings),
        OrderNumberStep(recorder),
        CallRequestStep(recorder, order_lookup),
        policy,
        settings,
    )
    return Container(
        settings=settings,
        db=db,
        crm=crm,
        kb=kb,
        llm=llm,
        emails=emails,
        attachments=attachments,
        templates=templates,
        labels=labels,
        comments=CommentsService(CommentsRepository(db), emails_repo),
        translation=TranslationService(emails_repo, TranslationsRepository(db), llm, settings),
        mailboxes=mailboxes,
        connections=connections,
        scenarios=scenarios,
        overview=OverviewService(OverviewRepository(db), outbox),
        drafts=drafts_service,
        auto_reply=auto_reply,
        reply_rules=reply_rules,
        policy=policy,
        badge_settings=BadgeSettingsService(BadgeSettingsRepository(db)),
        reset=ResetService(ResetRepository(db)),
        sources=sources_service,
        demo=DemoService(emails, sources_service, settings),
        calendar=calendar,
        forward=ForwardService(emails_repo, outbox, OutboxAttachmentsRepository(db), settings),
        meta=MetaService(outbox, settings, choice),
        models=models,
        priority=PriorityService(PriorityRepository(db)),
        usage=UsageService(usage_repo, settings),
        activity=ActivityService(ActivityRepository(db)),
        voice=VoiceService(llm, settings),
        worker=AgentWorker(
            runs, emails_repo, runner, ScreeningStep(policy, emails_repo, runs, recorder), settings
        ),
        sender=OutboxSender(
            outbox,
            OutboxAttachmentsRepository(db),
            drafts_repo,
            audit,
            connections,
            settings.MAIL_DAILY_LIMIT,
        ),
        runner=runner,
    )
