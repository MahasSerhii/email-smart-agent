import mimetypes
from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.limits import (
    ATTACHMENT_MAX_BYTES,
    FORWARD_SUBJECT_PREFIX,
    MAX_ATTACHMENTS_PER_EMAIL,
)
from email_agent.exceptions import (
    AttachmentTooLargeError,
    EmailNotFoundError,
    TooManyAttachmentsError,
)
from email_agent.models.domain import EmailRow
from email_agent.models.mail import MailAttachment
from email_agent.models.outbox import OutboxRow
from email_agent.models.upload import Upload
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.outbox_attachments import OutboxAttachmentsRepository

QUOTE_HEADER = "---------- Forwarded message ----------"


def build_forward_body(email: EmailRow, note: str | None) -> str:
    quoted = "\n".join(
        (
            QUOTE_HEADER,
            f"From: {email.sender}",
            f"Date: {email.received_at.isoformat()}",
            f"Subject: {email.subject}",
            "",
            email.body,
        )
    )
    intro = (note or "").strip()
    return f"{intro}\n\n{quoted}" if intro else quoted


def forward_subject(subject: str) -> str:
    if subject.lower().startswith(FORWARD_SUBJECT_PREFIX.lower()):
        return subject
    return f"{FORWARD_SUBJECT_PREFIX}{subject}"


@dataclass(frozen=True)
class ForwardTarget:
    to_address: str
    note: str | None = None
    subject: str | None = None
    body: str | None = None
    files: tuple[Upload, ...] = ()


class ForwardService:
    def __init__(
        self,
        emails: EmailsRepository,
        outbox: OutboxRepository,
        attachments: OutboxAttachmentsRepository,
        settings: Settings,
    ) -> None:
        self._emails = emails
        self._outbox = outbox
        self._attachments = attachments
        self._settings = settings

    async def forward(self, owner_id: UUID, email_id: UUID, target: ForwardTarget) -> OutboxRow:
        email = await self._emails.find_owned(email_id, owner_id)
        if email is None:
            raise EmailNotFoundError(str(email_id))
        files = await self._read_files(target.files)
        subject = target.subject or forward_subject(email.subject)
        body = target.body or build_forward_body(email, target.note)
        delay = (
            self._settings.MAIL_SEND_DELAY_SECONDS if self._settings.MAIL_SENDING_ENABLED else None
        )
        row = await self._outbox.create(
            None, email_id, owner_id, target.to_address, subject, body, delay
        )
        await self._attachments.add(row.id, files)
        return row

    @staticmethod
    async def _read_files(uploads: tuple[Upload, ...]) -> tuple[MailAttachment, ...]:
        if len(uploads) > MAX_ATTACHMENTS_PER_EMAIL:
            raise TooManyAttachmentsError(MAX_ATTACHMENTS_PER_EMAIL)
        files: list[MailAttachment] = []
        for upload in uploads:
            data = await upload.read()
            if len(data) > ATTACHMENT_MAX_BYTES:
                raise AttachmentTooLargeError(upload.filename, ATTACHMENT_MAX_BYTES)
            kind = mimetypes.guess_type(upload.filename)[0] or "application/octet-stream"
            files.append(MailAttachment(upload.filename, kind, data))
        return tuple(files)
