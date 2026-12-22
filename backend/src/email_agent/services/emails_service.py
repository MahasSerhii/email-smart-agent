import logging
from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import (
    AuditAction,
    AuditActor,
    EmailSource,
    TemplateKind,
    TonePreset,
)
from email_agent.constants.instruction import InstructionSource
from email_agent.constants.limits import EML_EXTENSION, LIST_LIMIT
from email_agent.constants.prompts import TONE_GUIDE
from email_agent.exceptions import (
    AppException,
    EmailNotFoundError,
    EmailTooLargeError,
    MailboxNotFoundError,
    RunInProgressError,
    TooManyEmailsError,
    UnsupportedFileTypeError,
)
from email_agent.models.domain import (
    AttachmentRow,
    AuditRow,
    DraftRow,
    EmailRow,
    RunRow,
    StepRow,
)
from email_agent.models.email_patch import EmailPatch
from email_agent.models.email_query import EmailQuery
from email_agent.models.outbox import OutboxRow
from email_agent.models.templates import TemplateRow
from email_agent.models.upload import Upload
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.mailboxes import MailboxesRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.services.attachments_service import AttachmentsService
from email_agent.services.labels_service import LabelsService
from email_agent.services.reference_urls import check_reference_urls
from email_agent.services.templates_service import TemplatesService
from email_agent.utils.eml_parser import parse_email

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RunOptions:
    tone_id: UUID | None = None
    instruction: str | None = None
    mailbox_id: UUID | None = None
    reference_urls: tuple[str, ...] = ()


@dataclass(frozen=True)
class ResolvedRun:
    tone: str
    tone_guide: str
    instruction: str | None
    instruction_source: InstructionSource = InstructionSource.NONE
    reference_urls: tuple[str, ...] = ()
    source_ids: tuple[UUID, ...] = ()
    template_name: str | None = None
    label_id: UUID | None = None
    reply_text: str = ""


@dataclass(frozen=True)
class EmailDetailData:
    email: EmailRow
    run: RunRow | None
    steps: list[StepRow]
    draft: DraftRow | None
    audit: list[AuditRow]
    attachments: list[AttachmentRow]
    outbox: OutboxRow | None = None


class EmailsService:
    def __init__(
        self,
        emails: EmailsRepository,
        runs: RunsRepository,
        drafts: DraftsRepository,
        audit: AuditRepository,
        mailboxes: MailboxesRepository,
        templates: TemplatesService,
        labels: LabelsService,
        attachments: AttachmentsService,
        outbox: OutboxRepository,
        settings: Settings,
    ) -> None:
        self._emails = emails
        self._runs = runs
        self._drafts = drafts
        self._audit = audit
        self._mailboxes = mailboxes
        self._templates = templates
        self._labels = labels
        self._attachments = attachments
        self._outbox = outbox
        self._settings = settings

    async def submit(
        self,
        owner_id: UUID,
        raw: str,
        source: EmailSource,
        options: RunOptions,
        files: list[Upload] | None = None,
    ) -> UUID:
        if len(raw) > self._settings.MAX_EMAIL_CHARS:
            raise EmailTooLargeError(self._settings.MAX_EMAIL_CHARS)
        parsed = parse_email(raw)
        if await self._emails.count_threads(owner_id) >= self._settings.MAX_EMAILS and not (
            await self._emails.joins_thread(owner_id, parsed)
        ):
            raise TooManyEmailsError(self._settings.MAX_EMAILS)
        await self._mailbox(owner_id, options.mailbox_id)
        resolved = await self._resolve(owner_id, options, f"{parsed.subject}\n{parsed.body}")
        prepared = await self._attachments.prepare(files or [])
        email = await self._emails.insert(owner_id, source, parsed, options.mailbox_id)
        await self._attachments.store(owner_id, email.id, prepared)
        await self._enqueue(email, resolved)
        logger.info("email_submitted email=%s source=%s", email.id, source)
        return email.id

    async def submit_upload(self, owner_id: UUID, upload: Upload, options: RunOptions) -> UUID:
        if not upload.filename.lower().endswith(EML_EXTENSION):
            raise UnsupportedFileTypeError(upload.filename)
        raw = (await upload.read()).decode("utf-8", errors="replace")
        return await self.submit(owner_id, raw, EmailSource.EML, options)

    async def list_all(self, owner_id: UUID, query: EmailQuery | None = None) -> list[EmailRow]:
        return await self._emails.list_for_owner(owner_id, query or EmailQuery(), LIST_LIMIT)

    async def detail(self, owner_id: UUID, email_id: UUID) -> EmailDetailData:
        email = await self._owned(owner_id, email_id)
        run = await self._runs.find_latest_for_email(email_id)
        attachments = await self._attachments.list_for_email(email_id)
        if run is None:
            return EmailDetailData(email, None, [], None, [], attachments)
        steps = await self._runs.list_steps(run.id)
        draft = await self._drafts.find_for_run(run.id)
        audit = await self._audit.list_for_run(run.id)
        sent = await self._outbox.find_latest_for_draft(draft.id) if draft else None
        return EmailDetailData(email, run, steps, draft, audit, attachments, sent)

    async def rerun(self, owner_id: UUID, email_id: UUID, options: RunOptions) -> None:
        email = await self._owned(owner_id, email_id)
        if await self._runs.has_active_run(email_id):
            raise RunInProgressError(str(email_id))
        resolved = await self._resolve(owner_id, options, f"{email.subject}\n{email.body}")
        await self._enqueue(email, resolved)

    async def remove(self, owner_id: UUID, email_id: UUID) -> None:
        if not await self._emails.delete_owned(email_id, owner_id):
            raise EmailNotFoundError(str(email_id))

    async def trash(self, owner_id: UUID, email_id: UUID) -> None:
        await self._require(await self._emails.set_trashed(email_id, owner_id, True), email_id)

    async def restore(self, owner_id: UUID, email_id: UUID) -> None:
        await self._require(await self._emails.set_trashed(email_id, owner_id, False), email_id)

    async def empty_trash(self, owner_id: UUID) -> int:
        return await self._emails.delete_trashed(owner_id)

    async def update_flags(
        self,
        owner_id: UUID,
        email_id: UUID,
        patch: EmailPatch,
    ) -> None:
        email = await self._owned(owner_id, email_id)
        if patch.starred is not None:
            await self._emails.set_starred(email.id, owner_id, patch.starred)
        if patch.spam is not None:
            await self._emails.set_spam(email.id, owner_id, patch.spam)
        if patch.thread_status is not None:
            await self._emails.set_thread_status(email.id, owner_id, patch.thread_status)
        if patch.status is not None:
            await self._emails.set_status_override(email.id, owner_id, patch.status)
        if patch.label_ids is not None:
            await self._emails.replace_labels(
                email.id, await self._labels.require_owned(owner_id, patch.label_ids)
            )

    @staticmethod
    async def _require(found: bool, email_id: UUID) -> None:
        if not found:
            raise EmailNotFoundError(str(email_id))

    async def _mailbox(self, owner_id: UUID, mailbox_id: UUID | None) -> None:
        if mailbox_id is None:
            return
        if await self._mailboxes.find_owned(mailbox_id, owner_id) is None:
            raise MailboxNotFoundError(str(mailbox_id))

    async def _resolve(self, owner_id: UUID, options: RunOptions, email_text: str) -> ResolvedRun:
        instruction = (options.instruction or "").strip() or None
        source = InstructionSource.REVIEWER if instruction else InstructionSource.NONE
        urls = check_reference_urls(options.reference_urls)
        matched = (
            await self._templates.match_instruction(owner_id, email_text)
            if instruction is None
            else None
        )
        if instruction is None and matched is None:
            template = await self._templates.default_instruction(owner_id)
            instruction = template.content if template else None
            source = InstructionSource.DEFAULT if template else InstructionSource.NONE
        if matched is not None:
            instruction = await self._templates.reference_text(owner_id, matched.content)
            source = InstructionSource.MATCHED
        tone = await self._tone(owner_id, options.tone_id, matched)
        source_ids = tuple(matched.source_ids) if matched else ()
        name = matched.name if matched else None
        label_id = matched.label_id if matched else None
        reply_text = matched.reply_text if matched and matched.reply_text_enabled else ""
        if tone is None:
            return ResolvedRun(
                TonePreset.FRIENDLY,
                TONE_GUIDE[TonePreset.FRIENDLY],
                instruction,
                source,
                urls,
                source_ids,
                name,
                label_id,
                reply_text,
            )
        return ResolvedRun(
            tone.name,
            tone.content,
            instruction,
            source,
            urls,
            source_ids,
            name,
            label_id,
            reply_text,
        )

    async def _tone(
        self, owner_id: UUID, tone_id: UUID | None, matched: TemplateRow | None
    ) -> TemplateRow | None:
        if tone_id is not None:
            return await self._templates.find_usable(owner_id, tone_id, TemplateKind.TONE)
        if matched is not None and matched.tone_id is not None:
            try:
                return await self._templates.find_usable(
                    owner_id, matched.tone_id, TemplateKind.TONE
                )
            except AppException:
                logger.warning("template %s points to an unusable tone", matched.id)
        return await self._templates.default_tone(owner_id)

    async def _enqueue(self, email: EmailRow, resolved: ResolvedRun) -> None:
        run = await self._runs.create(
            email.id,
            resolved.tone,
            resolved.tone_guide,
            resolved.instruction,
            resolved.instruction_source,
            list(resolved.reference_urls),
            list(resolved.source_ids),
            resolved.reply_text,
        )
        await self._audit.add(
            run.id, AuditActor.SYSTEM, AuditAction.EMAIL_RECEIVED, {"source": email.source}
        )
        if resolved.template_name is not None:
            await self._audit.add(
                run.id,
                AuditActor.SYSTEM,
                AuditAction.TEMPLATE_MATCHED,
                {"template": resolved.template_name},
            )
        if resolved.label_id is not None:
            await self._emails.add_label(email.id, resolved.label_id)

    async def _owned(self, owner_id: UUID, email_id: UUID) -> EmailRow:
        email = await self._emails.find_owned(email_id, owner_id)
        if email is None:
            raise EmailNotFoundError(str(email_id))
        return email
