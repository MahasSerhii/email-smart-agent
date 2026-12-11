from uuid import UUID, uuid4

import pytest

from email_agent.constants.enums import AuditAction, AuditActor, DraftStatus
from email_agent.container import Container
from email_agent.exceptions import DraftAlreadyReviewedError, DraftNotFoundError
from tests.helpers import draft_of, mail, submit_and_run

PLAIN = mail("Warranty question", "How long is the warranty on boots?")


async def _pending_draft(container: Container, owner: UUID) -> UUID:
    email_id = await submit_and_run(container, owner, PLAIN)
    return (await draft_of(container, owner, email_id)).id


async def test_approve_unchanged_writes_the_outbox(container: Container, owner: UUID) -> None:
    draft_id = await _pending_draft(container, owner)
    outcome = await container.drafts.approve(owner, draft_id, None)
    assert outcome.draft.status is DraftStatus.APPROVED
    assert outcome.outbox is not None
    assert outcome.outbox.to_address == "Anna <anna@example.com>"
    assert outcome.outbox.sent_at is None
    items = await container.meta.list_outbox(owner)
    assert [item.id for item in items] == [outcome.outbox.id]


async def test_approve_with_changes_marks_the_draft_edited(
    container: Container, owner: UUID
) -> None:
    draft_id = await _pending_draft(container, owner)
    outcome = await container.drafts.approve(owner, draft_id, "My own wording")
    assert outcome.draft.status is DraftStatus.EDITED
    assert outcome.draft.body == "My own wording"
    assert outcome.draft.original_body != "My own wording"


async def test_reject_keeps_the_outbox_empty(container: Container, owner: UUID) -> None:
    draft_id = await _pending_draft(container, owner)
    outcome = await container.drafts.reject(owner, draft_id, "Wrong tone")
    assert outcome.draft.status is DraftStatus.REJECTED
    assert outcome.draft.reject_reason == "Wrong tone"
    assert outcome.outbox is None
    assert await container.meta.list_outbox(owner) == []


async def test_a_draft_can_be_reviewed_only_once(container: Container, owner: UUID) -> None:
    draft_id = await _pending_draft(container, owner)
    await container.drafts.approve(owner, draft_id, None)
    with pytest.raises(DraftAlreadyReviewedError):
        await container.drafts.reject(owner, draft_id, None)


async def test_other_owners_cannot_review(container: Container, owner: UUID) -> None:
    draft_id = await _pending_draft(container, owner)
    with pytest.raises(DraftNotFoundError):
        await container.drafts.approve(uuid4(), draft_id, None)


async def test_human_decisions_are_audited(container: Container, owner: UUID) -> None:
    email_id = await submit_and_run(container, owner, PLAIN)
    draft = await draft_of(container, owner, email_id)
    await container.drafts.approve(owner, draft.id, None)
    detail = await container.emails.detail(owner, email_id)
    human = [row.action for row in detail.audit if row.actor is AuditActor.HUMAN]
    assert human == [AuditAction.DRAFT_APPROVED, AuditAction.OUTBOX_WRITTEN]
