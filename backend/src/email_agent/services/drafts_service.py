import logging
from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import AuditAction, AuditActor, DraftStatus, OutboxOrigin
from email_agent.exceptions import DraftAlreadyReviewedError, DraftNotFoundError
from email_agent.models.domain import DraftOwner, DraftRow
from email_agent.models.json_types import JsonObject
from email_agent.models.outbox import OutboxRow
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.services.connections_service import ConnectionsService
from email_agent.services.scenario_step import audit_payload
from email_agent.services.scenarios_service import ScenariosService

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ReviewOutcome:
    draft: DraftRow
    outbox: OutboxRow | None


class DraftsService:
    def __init__(
        self,
        drafts: DraftsRepository,
        outbox: OutboxRepository,
        audit: AuditRepository,
        settings: Settings,
        connections: ConnectionsService,
        scenarios: ScenariosService,
    ) -> None:
        self._scenarios = scenarios
        self._connections = connections
        self._drafts = drafts
        self._outbox = outbox
        self._audit = audit
        self._settings = settings

    async def approve(
        self,
        owner_id: UUID,
        draft_id: UUID,
        body: str | None,
        origin: OutboxOrigin = OutboxOrigin.MANUAL,
    ) -> ReviewOutcome:
        owned = await self._pending(owner_id, draft_id)
        final_body = body if body is not None else owned.draft.body
        edited = final_body != owned.draft.original_body
        status = DraftStatus.EDITED if edited else DraftStatus.APPROVED
        reviewed = await self._review(owned, status, final_body, None)
        message = await self._outbox.create(
            draft_id,
            owned.email_id,
            owner_id,
            owned.sender,
            reviewed.subject,
            final_body,
            self._delay(),
            origin,
        )
        action = AuditAction.DRAFT_EDITED if edited else AuditAction.DRAFT_APPROVED
        await self._log(reviewed, action, {"sendingEnabled": self._settings.MAIL_SENDING_ENABLED})
        await self._log(reviewed, AuditAction.OUTBOX_WRITTEN, {"outboxId": str(message.id)})
        await self._save_to_mailbox(owner_id, owned, reviewed.subject, final_body, reviewed)
        await self._send_to_apis(owner_id, owned, reviewed.subject, final_body, reviewed)
        return ReviewOutcome(reviewed, message)

    async def save_body(self, owner_id: UUID, draft_id: UUID, body: str) -> DraftRow:
        await self._pending(owner_id, draft_id)
        saved = await self._drafts.save_body(draft_id, body)
        if saved is None:
            raise DraftAlreadyReviewedError(str(draft_id))
        return saved

    def _delay(self) -> int | None:
        if not self._settings.MAIL_SENDING_ENABLED:
            return None
        return self._settings.MAIL_SEND_DELAY_SECONDS

    async def reject(self, owner_id: UUID, draft_id: UUID, reason: str | None) -> ReviewOutcome:
        owned = await self._pending(owner_id, draft_id)
        reviewed = await self._review(owned, DraftStatus.REJECTED, owned.draft.body, reason)
        await self._log(reviewed, AuditAction.DRAFT_REJECTED, {"reason": reason})
        return ReviewOutcome(reviewed, None)

    async def _save_to_mailbox(
        self, owner_id: UUID, owned: DraftOwner, subject: str, body: str, draft: DraftRow
    ) -> None:
        saved = await self._connections.save_draft(owner_id, owned.email_id, subject, body)
        if saved is None:
            return
        action = AuditAction.DRAFT_SAVED_TO_MAILBOX if saved else AuditAction.DRAFT_SAVE_FAILED
        await self._log(draft, action, {})

    async def _send_to_apis(
        self, owner_id: UUID, owned: DraftOwner, subject: str, body: str, draft: DraftRow
    ) -> None:
        outcomes = await self._scenarios.run_sends(owner_id, owned.email_id, subject, body)
        for outcome in outcomes:
            action = AuditAction.API_CALL_OK if outcome.ok else AuditAction.API_CALL_FAILED
            await self._log(draft, action, audit_payload(outcome))

    async def _pending(self, owner_id: UUID, draft_id: UUID) -> DraftOwner:
        owned = await self._drafts.find_owned(draft_id, owner_id)
        if owned is None:
            raise DraftNotFoundError(str(draft_id))
        if owned.draft.status is not DraftStatus.PENDING:
            raise DraftAlreadyReviewedError(str(draft_id))
        return owned

    async def _review(
        self, owned: DraftOwner, status: DraftStatus, body: str, reason: str | None
    ) -> DraftRow:
        reviewed = await self._drafts.review(owned.draft.id, status, body, reason)
        if reviewed is None:
            raise DraftAlreadyReviewedError(str(owned.draft.id))
        logger.info("draft_reviewed draft=%s status=%s", reviewed.id, reviewed.status)
        return reviewed

    async def _log(self, draft: DraftRow, action: AuditAction, payload: JsonObject) -> None:
        await self._audit.add(draft.run_id, AuditActor.HUMAN, action, payload)
