from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.limits import MAX_MAILBOXES
from email_agent.exceptions import MailboxLimitReachedError, MailboxNotFoundError
from email_agent.models.domain import MailboxRow
from email_agent.repositories.mailboxes import MailboxesRepository
from email_agent.services.templates_service import TemplatesService


@dataclass(frozen=True)
class MailboxInput:
    name: str


@dataclass(frozen=True)
class MailboxPatch:
    name: str | None = None
    enabled: bool | None = None


class MailboxesService:
    def __init__(self, mailboxes: MailboxesRepository, templates: TemplatesService) -> None:
        self._mailboxes = mailboxes
        self._templates = templates

    async def list_all(self, owner_id: UUID) -> list[MailboxRow]:
        await self._templates.ensure_seeded(owner_id)
        return await self._mailboxes.list_for_owner(owner_id)

    async def find(self, owner_id: UUID, mailbox_id: UUID) -> MailboxRow:
        mailbox = await self._mailboxes.find_owned(mailbox_id, owner_id)
        if mailbox is None:
            raise MailboxNotFoundError(str(mailbox_id))
        return mailbox

    async def create(self, owner_id: UUID, data: MailboxInput) -> MailboxRow:
        if await self._mailboxes.count(owner_id) >= MAX_MAILBOXES:
            raise MailboxLimitReachedError(MAX_MAILBOXES)
        return await self._mailboxes.insert(owner_id, data.name.strip())

    async def update(self, owner_id: UUID, mailbox_id: UUID, patch: MailboxPatch) -> MailboxRow:
        current = await self.find(owner_id, mailbox_id)
        saved = await self._mailboxes.update(
            current.model_copy(
                update={
                    "name": current.name if patch.name is None else patch.name.strip(),
                    "enabled": current.enabled if patch.enabled is None else patch.enabled,
                }
            )
        )
        if saved is None:
            raise MailboxNotFoundError(str(mailbox_id))
        return saved

    async def delete(self, owner_id: UUID, mailbox_id: UUID) -> None:
        if not await self._mailboxes.delete(mailbox_id, owner_id):
            raise MailboxNotFoundError(str(mailbox_id))
