import asyncio
from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import AttachmentKind
from email_agent.constants.limits import (
    ATTACHMENT_MAX_BYTES,
    ATTACHMENT_TEXT_MAX_CHARS,
    MAX_ATTACHMENTS_PER_EMAIL,
)
from email_agent.exceptions import (
    AttachmentNotFoundError,
    AttachmentTooLargeError,
    EmailNotFoundError,
    TooManyAttachmentsError,
)
from email_agent.models.domain import AttachmentRow
from email_agent.models.llm import ImageInput
from email_agent.models.upload import Upload
from email_agent.repositories.attachments import AttachmentsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.services.llm_service import LlmService
from email_agent.utils.attachment_text import classify_attachment, extract_text
from email_agent.utils.text_util import truncate


@dataclass(frozen=True)
class PreparedAttachment:
    filename: str
    content_type: str
    kind: AttachmentKind
    size_bytes: int
    text: str


class AttachmentsService:
    def __init__(
        self, attachments: AttachmentsRepository, emails: EmailsRepository, llm: LlmService
    ) -> None:
        self._attachments = attachments
        self._emails = emails
        self._llm = llm

    async def list_for_email(self, email_id: UUID) -> list[AttachmentRow]:
        return await self._attachments.list_for_email(email_id)

    async def prepare(
        self, uploads: list[Upload], already_attached: int = 0
    ) -> list[PreparedAttachment]:
        if already_attached + len(uploads) > MAX_ATTACHMENTS_PER_EMAIL:
            raise TooManyAttachmentsError(MAX_ATTACHMENTS_PER_EMAIL)
        return [await self._prepare_one(upload) for upload in uploads]

    async def store(
        self, owner_id: UUID, email_id: UUID, prepared: list[PreparedAttachment]
    ) -> list[AttachmentRow]:
        return [
            await self._attachments.insert(
                email_id,
                owner_id,
                item.filename,
                item.content_type,
                item.kind,
                item.size_bytes,
                item.text,
            )
            for item in prepared
        ]

    async def add(
        self, owner_id: UUID, email_id: UUID, uploads: list[Upload]
    ) -> list[AttachmentRow]:
        if await self._emails.find_owned(email_id, owner_id) is None:
            raise EmailNotFoundError(str(email_id))
        prepared = await self.prepare(uploads, await self._attachments.count(email_id))
        await self.store(owner_id, email_id, prepared)
        return await self._attachments.list_for_email(email_id)

    async def remove(self, owner_id: UUID, attachment_id: UUID) -> None:
        if not await self._attachments.delete(attachment_id, owner_id):
            raise AttachmentNotFoundError(str(attachment_id))

    async def _prepare_one(self, upload: Upload) -> PreparedAttachment:
        data = await upload.read()
        if len(data) > ATTACHMENT_MAX_BYTES:
            raise AttachmentTooLargeError(upload.filename, ATTACHMENT_MAX_BYTES)
        file = classify_attachment(upload.filename, data)
        if file.kind is AttachmentKind.IMAGE:
            description = await self._llm.describe_image(
                ImageInput(data, file.content_type, upload.filename)
            )
            text = truncate(description.strip(), ATTACHMENT_TEXT_MAX_CHARS)
        else:
            text = await asyncio.to_thread(extract_text, upload.filename, data, file)
        return PreparedAttachment(upload.filename, file.content_type, file.kind, len(data), text)
