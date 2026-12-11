import os
from dataclasses import dataclass

from email_agent.config import LlmProviderName, Settings
from email_agent.database import Database
from email_agent.models.llm import LlmProvider
from email_agent.models.mail import MailClient
from email_agent.providers.fake_provider import FakeProvider
from email_agent.providers.imap_client import ImapMailClient
from email_agent.providers.ollama_provider import OllamaProvider
from email_agent.providers.openai_provider import OpenAiProvider
from email_agent.providers.recording_provider import RecordingProvider
from email_agent.providers.replay_provider import ReplayProvider
from email_agent.repositories.attachments import AttachmentsRepository
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.comments import CommentsRepository
from email_agent.repositories.connections import ConnectionsRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.kb import KbRepository
from email_agent.repositories.labels import LabelsRepository
from email_agent.repositories.mailboxes import MailboxesRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.overview import OverviewRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.repositories.scenarios import ScenariosRepository
from email_agent.repositories.templates import TemplatesRepository
from email_agent.repositories.translations import TranslationsRepository
from email_agent.repositories.usage import UsageRepository
from email_agent.services.agent_model import AgentModel
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.agent_runner import AgentRunner
from email_agent.services.agent_tools import AgentTools
from email_agent.services.agent_worker import AgentWorker
from email_agent.services.api_caller import ApiCaller
from email_agent.services.attachments_service import AttachmentsService
from email_agent.services.calendar_service import CalendarService
from email_agent.services.comments_service import CommentsService
from email_agent.services.connections_service import ConnectionsService
from email_agent.services.crm_client import CrmClient
from email_agent.services.drafts_service import DraftsService
from email_agent.services.emails_service import EmailsService
from email_agent.services.kb_service import KbService
from email_agent.services.labels_service import LabelsService
from email_agent.services.llm_service import LlmService
from email_agent.services.mailboxes_service import MailboxesService
from email_agent.services.meta_service import MetaService
from email_agent.services.overview_service import OverviewService
from email_agent.services.page_reader import PageReader
from email_agent.services.reference_step import ReferenceStep
from email_agent.services.scenario_step import ScenarioStep
from email_agent.services.scenarios_service import ScenariosService
from email_agent.services.templates_service import TemplatesService
from email_agent.services.translation_service import TranslationService
from email_agent.services.usage_service import UsageService
from email_agent.services.voice_service import VoiceService

RECORD_FLAG = "LLM_RECORD"
TRUE = "true"


def create_base_provider(settings: Settings) -> LlmProvider:
    match settings.LLM_PROVIDER:
        case LlmProviderName.OPENAI:
            return OpenAiProvider(settings)
        case LlmProviderName.OLLAMA:
            return OllamaProvider(settings)
        case LlmProviderName.FAKE:
            return FakeProvider()
        case LlmProviderName.REPLAY:
            return ReplayProvider(settings.EVAL_DIR)


def create_provider(settings: Settings) -> LlmProvider:
    base = create_base_provider(settings)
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
    usage: UsageService
    voice: VoiceService
    worker: AgentWorker
    runner: AgentRunner

    async def start(self) -> None:
        await self.db.open()
        await self.kb.load()

    async def stop(self) -> None:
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
    templates = TemplatesService(TemplatesRepository(db))
    labels = LabelsService(LabelsRepository(db))
    crm = CrmClient(settings.CRM_URL)
    kb = KbService(kb_repo, settings.DATA_DIR)
    llm = LlmService(provider or create_provider(settings), usage_repo, settings)
    recorder = AgentRecorder(runs, audit)
    model = AgentModel(llm, recorder, settings.AGENT_STEP_TIMEOUT_MS)
    tools = AgentTools(kb, CalendarService(settings.DATA_DIR), crm)
    attachments_repo = AttachmentsRepository(db)
    attachments = AttachmentsService(attachments_repo, emails_repo, llm)
    mailboxes = MailboxesService(mailboxes_repo, templates)
    caller = api_caller or ApiCaller(settings)
    scenarios = ScenariosService(ScenariosRepository(db), mailboxes, emails_repo, caller, settings)
    runner = AgentRunner(
        emails_repo,
        runs,
        drafts_repo,
        attachments_repo,
        recorder,
        model,
        tools,
        ScenarioStep(scenarios, recorder, settings),
        ReferenceStep(PageReader(caller), recorder, settings),
        settings,
    )
    emails = EmailsService(
        emails_repo,
        runs,
        drafts_repo,
        audit,
        mailboxes_repo,
        templates,
        labels,
        attachments,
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
        overview=OverviewService(OverviewRepository(db)),
        drafts=DraftsService(drafts_repo, outbox, audit, settings, connections, scenarios),
        meta=MetaService(outbox, settings),
        usage=UsageService(usage_repo, settings),
        voice=VoiceService(llm, settings),
        worker=AgentWorker(runs, emails_repo, runner, settings),
        runner=runner,
    )
