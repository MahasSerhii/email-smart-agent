from uuid import UUID

from fastapi import APIRouter

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_draft_view, to_review_result
from email_agent.api.schemas.email import (
    ApproveDraftRequest,
    DraftView,
    RejectDraftRequest,
    SaveDraftBodyRequest,
)
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.outbox import ReviewResult

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409)
}

router = APIRouter(prefix="/api/drafts", tags=["drafts"], responses=ERRORS)


@router.post("/{draft_id}/approve", summary="Approve a draft, optionally with an edited body")
async def approve_draft(
    draft_id: UUID, body: ApproveDraftRequest, container: ContainerDep, owner: OwnerDep
) -> ReviewResult:
    return to_review_result(await container.drafts.approve(owner, draft_id, body.body))


@router.post("/{draft_id}/reject", summary="Reject a draft")
async def reject_draft(
    draft_id: UUID, body: RejectDraftRequest, container: ContainerDep, owner: OwnerDep
) -> ReviewResult:
    return to_review_result(await container.drafts.reject(owner, draft_id, body.reason))


@router.put("/{draft_id}/body", summary="Save an edit of a draft that is still waiting for review")
async def save_draft_body(
    draft_id: UUID, body: SaveDraftBodyRequest, container: ContainerDep, owner: OwnerDep
) -> DraftView:
    return to_draft_view(await container.drafts.save_body(owner, draft_id, body.body))
