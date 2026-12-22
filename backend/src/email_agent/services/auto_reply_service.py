import logging
from datetime import UTC, datetime, timedelta

from email_agent.constants.enums import AuditAction, AuditActor, OutboxOrigin, SettingKey
from email_agent.constants.limits import AUTO_REPLY_MAX_AGE_HOURS
from email_agent.models.domain import DraftRow, EmailRow
from email_agent.repositories.app_settings import AppSettingsRepository
from email_agent.repositories.audit import AuditRepository
from email_agent.services.drafts_service import DraftsService

logger = logging.getLogger(__name__)

ENABLED = "true"
DISABLED = "false"
OLD_EMAIL_REASON = (
    f"The email is more than {AUTO_REPLY_MAX_AGE_HOURS} hours old, so a person must review "
    "the draft before it is sent."
)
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

    @staticmethod
    def _is_old(email: EmailRow) -> bool:
        age = datetime.now(UTC) - email.received_at
        return age > timedelta(hours=AUTO_REPLY_MAX_AGE_HOURS)

    async def after_draft(
        self, email: EmailRow, draft: DraftRow, review_reason: str | None = None
    ) -> None:
        if not await self.is_enabled():
            return
        reason = INJECTION_REASON if email.injection_suspected else review_reason
        if reason is None and self._is_old(email):
            reason = OLD_EMAIL_REASON
        if reason:
            await self._audit.add(
                draft.run_id,
                AuditActor.SYSTEM,
                AuditAction.AUTO_REPLY_SKIPPED,
                {"reason": reason},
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
