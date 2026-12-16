import logging

from email_agent.constants.enums import AuditAction, AuditActor, OutboxOrigin, SettingKey
from email_agent.models.domain import DraftRow, EmailRow
from email_agent.repositories.app_settings import AppSettingsRepository
from email_agent.repositories.audit import AuditRepository
from email_agent.services.drafts_service import DraftsService

logger = logging.getLogger(__name__)

ENABLED = "true"
DISABLED = "false"
INJECTION_REASON = "The email looks like a prompt injection, so a person must review the draft."


class AutoReplyService:
    def __init__(
        self,
        settings_repo: AppSettingsRepository,
        drafts: DraftsService,
        audit: AuditRepository,
    ) -> None:
        self._repo = settings_repo
        self._drafts = drafts
        self._audit = audit

    async def is_enabled(self) -> bool:
        return await self._repo.get(SettingKey.AUTO_REPLY) == ENABLED

    async def set_enabled(self, enabled: bool) -> bool:
        await self._repo.put(SettingKey.AUTO_REPLY, ENABLED if enabled else DISABLED)
        return enabled

    async def after_draft(self, email: EmailRow, draft: DraftRow) -> None:
        if not await self.is_enabled():
            return
        if email.injection_suspected:
            await self._audit.add(
                draft.run_id,
                AuditActor.SYSTEM,
                AuditAction.AUTO_REPLY_SKIPPED,
                {"reason": INJECTION_REASON},
            )
            return
        outcome = await self._drafts.approve(email.owner_id, draft.id, None, OutboxOrigin.AUTO)
        logger.info("auto_reply email=%s", email.id)
        await self._audit.add(
            draft.run_id,
            AuditActor.SYSTEM,
            AuditAction.AUTO_REPLY_QUEUED,
            {"draftId": str(outcome.draft.id)},
        )
