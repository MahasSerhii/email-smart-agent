import asyncio
import contextlib
import logging
from uuid import UUID

from email_agent.constants.enums import AuditAction, AuditActor
from email_agent.constants.limits import POLL_INTERVAL_SECONDS
from email_agent.constants.send_guard import SENT_WINDOW_HOURS, SendFailure
from email_agent.models.outbox import OutboxRow
from email_agent.outbox_exceptions import OutboxNotCancellableError, OutboxNotFoundError
from email_agent.repositories.audit import AuditRepository
from email_agent.repositories.drafts import DraftsRepository
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.outbox_attachments import OutboxAttachmentsRepository
from email_agent.services.connections_service import ConnectionsService

logger = logging.getLogger(__name__)


class OutboxSender:
    def __init__(
        self,
        outbox: OutboxRepository,
        attachments: OutboxAttachmentsRepository,
        drafts: DraftsRepository,
        audit: AuditRepository,
        connections: ConnectionsService,
        daily_limit: int,
    ) -> None:
        self._outbox = outbox
        self._attachments = attachments
        self._drafts = drafts
        self._audit = audit
        self._connections = connections
        self._daily_limit = daily_limit
        self._task: asyncio.Task[None] | None = None

    def start(self) -> None:
        self._task = asyncio.create_task(self._poll_forever())

    async def stop(self) -> None:
        if self._task is None:
            return
        self._task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await self._task
        self._task = None

    async def dispatch_due(self) -> int:
        rows = await self._outbox.claim_due()
        for row in rows:
            await self._send(row)
        return len(rows)

    async def cancel(self, owner_id: UUID, outbox_id: UUID) -> OutboxRow:
        cancelled = await self._outbox.cancel(outbox_id, owner_id)
        if cancelled is None:
            if await self._outbox.find_owned(outbox_id, owner_id) is None:
                raise OutboxNotFoundError(str(outbox_id))
            raise OutboxNotCancellableError(str(outbox_id))
        await self._log(cancelled, AuditAction.MAIL_CANCELLED)
        if cancelled.draft_id is not None:
            await self._drafts.reopen(cancelled.draft_id)
        return cancelled

    async def _block_reason(self, row: OutboxRow) -> SendFailure | None:
        if await self._connections.is_own_address(row.owner_id, row.to_address):
            return SendFailure.OWN_ADDRESS
        sent_today = await self._outbox.count_sent_since(row.owner_id, SENT_WINDOW_HOURS)
        if sent_today >= self._daily_limit:
            return SendFailure.DAILY_LIMIT
        return None

    async def _send(self, row: OutboxRow) -> None:
        blocked = await self._block_reason(row)
        if blocked is not None:
            await self._outbox.mark_failed(row.id, blocked)
            await self._log(row, AuditAction.MAIL_SEND_FAILED)
            return
        sent = await self._connections.send_mail(
            row.owner_id,
            row.email_id,
            row.to_address,
            row.subject,
            row.body,
            await self._attachments.list_for(row.id),
        )
        if sent:
            await self._outbox.mark_sent(row.id)
        else:
            reason = SendFailure.NOT_CONFIGURED if sent is None else SendFailure.PROVIDER
            await self._outbox.mark_failed(row.id, reason)
        await self._log(row, AuditAction.MAIL_SENT if sent else AuditAction.MAIL_SEND_FAILED)

    async def _log(self, row: OutboxRow, action: AuditAction) -> None:
        if row.draft_id is None:
            return
        owned = await self._drafts.find_owned(row.draft_id, row.owner_id)
        if owned is not None:
            await self._audit.add(
                owned.draft.run_id, AuditActor.HUMAN, action, {"to": row.to_address}
            )

    async def _poll_forever(self) -> None:
        while True:
            try:
                await self.dispatch_due()
            except Exception:
                logger.exception("Outbox dispatch failed")
            await asyncio.sleep(POLL_INTERVAL_SECONDS)
