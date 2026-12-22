import asyncio
import logging
from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import EmailSource, MailProvider
from email_agent.constants.limits import (
    DEFAULT_IMAP_FOLDER,
    GMAIL_DRAFTS_FOLDER,
    GMAIL_IMAP_HOST,
    GMAIL_IMAP_PORT,
    MAIL_SYNC_BATCH,
)
from email_agent.exceptions import (
    AppException,
    FieldError,
    TooManyEmailsError,
    ValidationFailedError,
)
from email_agent.integration_exceptions import (
    ConnectionNotFoundError,
    MailHostBlockedError,
    MailNotConfiguredError,
    ServerMailboxNotSetError,
)
from email_agent.models.domain import ConnectionRow, EmailRow
from email_agent.models.mail import (
    DraftMessage,
    MailAttachment,
    MailClient,
    MailPeriod,
    MailSettings,
)
from email_agent.repositories.connections import ConnectionsRepository
from email_agent.repositories.emails import EmailsRepository
from email_agent.services.emails_service import EmailsService, RunOptions
from email_agent.services.mailboxes_service import MailboxesService, MailboxInput
from email_agent.utils.eml_parser import parse_email
from email_agent.utils.host_guard import is_public_host
from email_agent.utils.secret_box import SecretBox, is_valid_key

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ConnectionInput:
    provider: MailProvider
    host: str
    port: int
    username: str
    password: str | None
    folder: str
    drafts_folder: str


@dataclass(frozen=True)
class SyncResult:
    fetched: int
    limit_reached: bool


SERVER_MAILBOX_NAME = "Gmail"


class ConnectionsService:
    def __init__(
        self,
        connections: ConnectionsRepository,
        mailboxes: MailboxesService,
        emails: EmailsService,
        emails_repo: EmailsRepository,
        client: MailClient,
        settings: Settings,
    ) -> None:
        self._connections = connections
        self._mailboxes = mailboxes
        self._emails = emails
        self._emails_repo = emails_repo
        self._client = client
        self._settings = settings

    async def list_for_owner(self, owner_id: UUID) -> list[ConnectionRow]:
        return await self._connections.list_for_owner(owner_id)

    async def save(self, owner_id: UUID, mailbox_id: UUID, data: ConnectionInput) -> ConnectionRow:
        box = self._box()
        await self._mailboxes.find(owner_id, mailbox_id)
        await self._guard_host(data.host)
        existing = await self._connections.find(mailbox_id, owner_id)
        if data.password:
            password_enc = box.encrypt(data.password)
        elif existing is not None:
            password_enc = existing.password_enc
        else:
            raise ConnectionNotFoundError(str(mailbox_id))
        return await self._connections.upsert(
            mailbox_id,
            owner_id,
            data.provider,
            data.host.strip().lower(),
            data.port,
            data.username.strip(),
            password_enc,
            data.folder.strip(),
            data.drafts_folder.strip(),
        )

    async def save_server_account(self, owner_id: UUID, mailbox_id: UUID) -> ConnectionRow:
        if not self._settings.server_mailbox_ready:
            raise ServerMailboxNotSetError
        data = ConnectionInput(
            MailProvider.GMAIL,
            GMAIL_IMAP_HOST,
            GMAIL_IMAP_PORT,
            self._settings.GMAIL_IMAP_USER,
            self._settings.GMAIL_IMAP_APP_PASSWORD.strip(),
            DEFAULT_IMAP_FOLDER,
            GMAIL_DRAFTS_FOLDER,
        )
        return await self.save(owner_id, mailbox_id, data)

    async def ensure_server_account(self, owner_id: UUID) -> None:
        key = self._settings.SECRETS_KEY
        if not self._settings.server_mailbox_ready or not key or not is_valid_key(key):
            return
        if await self._connections.list_for_owner(owner_id):
            return
        boxes = await self._mailboxes.list_all(owner_id)
        mailbox = (
            boxes[0]
            if boxes
            else await self._mailboxes.create(owner_id, MailboxInput(SERVER_MAILBOX_NAME))
        )
        try:
            await self.save_server_account(owner_id, mailbox.id)
        except MailHostBlockedError:
            logger.warning("Server mail account was not connected: host is not allowed")

    async def remove(self, owner_id: UUID, mailbox_id: UUID) -> None:
        if not await self._connections.delete(mailbox_id, owner_id):
            raise ConnectionNotFoundError(str(mailbox_id))

    async def test(self, owner_id: UUID, mailbox_id: UUID) -> None:
        row = await self._row(owner_id, mailbox_id)
        await self._guard_host(row.host)
        await self._client.check(self._mail_settings(row))

    async def sync(
        self, owner_id: UUID, mailbox_id: UUID, period: MailPeriod | None = None
    ) -> SyncResult:
        window = period or MailPeriod()
        if window.since and window.until and window.since > window.until:
            raise ValidationFailedError([FieldError("since", "Must not be after the end date")])
        row = await self._row(owner_id, mailbox_id)
        await self._guard_host(row.host)
        try:
            result = await self._client.fetch_new(
                self._mail_settings(row), row.last_uid, row.uid_validity, MAIL_SYNC_BATCH, window
            )
        except AppException as error:
            await self._connections.record_sync(mailbox_id, None, row.last_uid, str(error.code))
            raise
        last_uid = row.last_uid if row.uid_validity in (None, result.uid_validity) else 0
        fetched = 0
        limit_reached = False
        for message in result.messages:
            raw = message.raw.decode("utf-8", errors="replace")
            message_id = parse_email(raw).message_id
            if message_id and await self._emails_repo.has_message(owner_id, message_id):
                last_uid = max(last_uid, message.uid)
                continue
            try:
                await self._emails.submit(
                    owner_id, raw, EmailSource.IMAP, RunOptions(mailbox_id=mailbox_id)
                )
            except TooManyEmailsError:
                limit_reached = True
                break
            fetched += 1
            last_uid = max(last_uid, message.uid)
        await self._connections.record_sync(mailbox_id, result.uid_validity, last_uid, None)
        logger.info("mailbox_synced mailbox=%s fetched=%s", mailbox_id, fetched)
        return SyncResult(fetched, limit_reached)

    async def save_draft(
        self, owner_id: UUID, email_id: UUID, subject: str, body: str
    ) -> bool | None:
        email = await self._emails_repo.find_owned(email_id, owner_id)
        if email is None or email.mailbox_id is None:
            return None
        row = await self._connections.find(email.mailbox_id, owner_id)
        if row is None:
            return None
        try:
            await self._client.save_draft(
                self._mail_settings(row),
                DraftMessage(email.sender, row.username, subject, body, None),
            )
        except AppException as error:
            logger.warning("draft_save_failed mailbox=%s code=%s", row.mailbox_id, error.code)
            return False
        return True

    async def is_own_address(self, owner_id: UUID, address: str) -> bool:
        target = address.strip().lower()
        rows = await self._connections.list_for_owner(owner_id)
        return any(row.username.strip().lower() == target for row in rows)

    async def send_mail(
        self,
        owner_id: UUID,
        email_id: UUID | None,
        to_address: str,
        subject: str,
        body: str,
        attachments: tuple[MailAttachment, ...] = (),
    ) -> bool | None:
        email = await self._emails_repo.find_owned(email_id, owner_id) if email_id else None
        row = await self._sending_row(owner_id, email.mailbox_id if email else None)
        if row is None:
            return None
        message = DraftMessage(
            to_address,
            row.username,
            subject,
            body,
            email.message_id if email else None,
            self._references(email),
            attachments,
        )
        try:
            await self._client.send(self._mail_settings(row), message)
        except AppException as error:
            logger.warning("mail_send_failed mailbox=%s code=%s", row.mailbox_id, error.code)
            return False
        return True

    @staticmethod
    def _references(email: EmailRow | None) -> tuple[str, ...]:
        if email is None or not email.message_id or not email.thread_key:
            return ()
        root = f"<{email.thread_key}>"
        return (root,) if "@" in root and root != email.message_id else ()

    async def _sending_row(self, owner_id: UUID, mailbox_id: UUID | None) -> ConnectionRow | None:
        if mailbox_id is not None:
            found = await self._connections.find(mailbox_id, owner_id)
            if found is not None:
                return found
        rows = await self._connections.list_for_owner(owner_id)
        return rows[0] if rows else None

    async def _row(self, owner_id: UUID, mailbox_id: UUID) -> ConnectionRow:
        row = await self._connections.find(mailbox_id, owner_id)
        if row is None:
            raise ConnectionNotFoundError(str(mailbox_id))
        return row

    def _box(self) -> SecretBox:
        key = self._settings.SECRETS_KEY
        if not key or not is_valid_key(key):
            raise MailNotConfiguredError
        return SecretBox(key)

    def _mail_settings(self, row: ConnectionRow) -> MailSettings:
        password = self._box().decrypt(row.password_enc)
        if password is None:
            raise MailNotConfiguredError
        return MailSettings(
            row.host, row.port, row.username, password, row.folder, row.drafts_folder
        )

    async def _guard_host(self, host: str) -> None:
        if self._settings.ALLOW_PRIVATE_MAIL_HOSTS:
            return
        if not await asyncio.to_thread(is_public_host, host.strip()):
            raise MailHostBlockedError(host)
