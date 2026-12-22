from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.limits import (
    DRAFT_BODY_MAX_LENGTH,
    INSTRUCTION_MAX_LENGTH,
    LIST_LIMIT,
    MAX_MAILBOXES,
    MAX_TEMPLATES_PER_KIND,
    NAME_MAX_LENGTH,
    TONE_GUIDE_MAX_LENGTH,
)
from email_agent.models.llm import ModelChoice
from email_agent.models.outbox import OutboxRow
from email_agent.repositories.outbox import OutboxRepository
from email_agent.utils.demo_pack import count_demo_emails


@dataclass(frozen=True)
class Meta:
    model: str
    sending_enabled: bool
    instruction_max_length: int
    tone_guide_max_length: int
    name_max_length: int
    max_templates_per_kind: int
    max_mailboxes: int
    draft_max_length: int
    max_email_chars: int
    max_emails: int
    demo_email_count: int
    server_mailbox_available: bool


class MetaService:
    def __init__(self, outbox: OutboxRepository, settings: Settings, choice: ModelChoice) -> None:
        self._outbox = outbox
        self._choice = choice
        self._settings = settings

    def meta(self) -> Meta:
        return Meta(
            model=self._choice.chat,
            sending_enabled=self._settings.MAIL_SENDING_ENABLED,
            instruction_max_length=INSTRUCTION_MAX_LENGTH,
            tone_guide_max_length=TONE_GUIDE_MAX_LENGTH,
            name_max_length=NAME_MAX_LENGTH,
            max_templates_per_kind=MAX_TEMPLATES_PER_KIND,
            max_mailboxes=MAX_MAILBOXES,
            draft_max_length=DRAFT_BODY_MAX_LENGTH,
            max_email_chars=self._settings.MAX_EMAIL_CHARS,
            max_emails=self._settings.MAX_EMAILS,
            demo_email_count=count_demo_emails(self._settings.DEMO_DIR),
            server_mailbox_available=self._settings.server_mailbox_ready,
        )

    async def list_outbox(self, owner_id: UUID) -> list[OutboxRow]:
        return await self._outbox.list_for_owner(owner_id, LIST_LIMIT)
