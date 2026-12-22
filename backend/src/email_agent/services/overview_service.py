from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field, replace
from uuid import UUID

from email_agent.constants.enums import EmailCategory, EmailStatus, Urgency
from email_agent.models.domain import LabelCountRow, OverviewRow
from email_agent.repositories.outbox import OutboxRepository
from email_agent.repositories.overview import OverviewRepository
from email_agent.utils.email_status import effective_status


@dataclass(frozen=True)
class MailboxCount:
    mailbox_id: UUID | None
    total: int
    awaiting_review: int


@dataclass(frozen=True)
class Overview:
    total: int = 0
    awaiting_review: int = 0
    approved: int = 0
    rejected: int = 0
    escalated: int = 0
    processing: int = 0
    failed: int = 0
    starred: int = 0
    spam: int = 0
    trashed: int = 0
    outbox: int = 0
    ignored: int = 0
    by_category: dict[EmailCategory, int] = field(default_factory=dict)
    by_urgency: dict[Urgency, int] = field(default_factory=dict)
    by_mailbox: list[MailboxCount] = field(default_factory=list)
    by_label: list[LabelCountRow] = field(default_factory=list)


def _status(row: OverviewRow) -> EmailStatus | None:
    return effective_status(row.status_override, row.run_status, row.draft_status)


def _awaiting(row: OverviewRow) -> bool:
    return _status(row) is EmailStatus.AWAITING_REVIEW


def _count(rows: list[OverviewRow], predicate: Callable[[OverviewRow], bool]) -> int:
    return sum(row.total for row in rows if predicate(row))


def build_overview(rows: list[OverviewRow], mailbox_id: UUID | None) -> Overview:
    in_mailbox = [row for row in rows if mailbox_id is None or row.mailbox_id == mailbox_id]
    scoped = [row for row in in_mailbox if not row.trashed and not row.spam]
    categories: Counter[EmailCategory] = Counter()
    urgencies: Counter[Urgency] = Counter()
    for row in scoped:
        if row.category is not None:
            categories[row.category] += row.total
        if row.urgency is not None:
            urgencies[row.urgency] += row.total
    per_mailbox: dict[UUID | None, list[OverviewRow]] = {}
    for row in rows:
        if row.trashed or row.spam:
            continue
        per_mailbox.setdefault(row.mailbox_id, []).append(row)
    return Overview(
        total=sum(row.total for row in scoped),
        awaiting_review=_count(scoped, _awaiting),
        approved=_count(scoped, lambda row: _status(row) is EmailStatus.APPROVED),
        rejected=_count(scoped, lambda row: _status(row) is EmailStatus.REJECTED),
        escalated=_count(scoped, lambda row: _status(row) is EmailStatus.ESCALATED),
        processing=_count(scoped, lambda row: _status(row) is EmailStatus.PROCESSING),
        failed=_count(scoped, lambda row: _status(row) is EmailStatus.FAILED),
        starred=_count(scoped, lambda row: row.starred),
        spam=_count(in_mailbox, lambda row: row.spam and not row.trashed),
        trashed=_count(in_mailbox, lambda row: row.trashed),
        by_category=dict(categories),
        by_urgency=dict(urgencies),
        by_mailbox=[
            MailboxCount(
                key,
                sum(item.total for item in items),
                sum(item.total for item in items if _awaiting(item)),
            )
            for key, items in per_mailbox.items()
        ],
    )


class OverviewService:
    def __init__(self, overview: OverviewRepository, outbox: OutboxRepository) -> None:
        self._overview = overview
        self._outbox = outbox

    async def get(self, owner_id: UUID, mailbox_id: UUID | None) -> Overview:
        built = build_overview(await self._overview.groups(owner_id), mailbox_id)
        return replace(
            built,
            outbox=await self._outbox.count(owner_id),
            ignored=await self._overview.ignored_count(owner_id),
            by_label=await self._overview.label_counts(owner_id),
        )
