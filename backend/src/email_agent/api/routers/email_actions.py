from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Response, UploadFile, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_comment_view, to_outbox_item
from email_agent.api.schemas.actions import (
    CommentList,
    CommentRequest,
    CommentView,
    ForwardRequest,
    TranslateRequest,
    TranslationView,
)
from email_agent.api.schemas.email import UpdateEmailRequest
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.outbox_item import OutboxItem
from email_agent.constants.limits import (
    ADDRESS_MAX_LENGTH,
    ADDRESS_PATTERN,
    FORWARD_BODY_MAX_LENGTH,
    FORWARD_SUBJECT_MAX_LENGTH,
)
from email_agent.models.email_patch import EmailPatch
from email_agent.models.upload import Upload
from email_agent.services.forward_service import ForwardTarget

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409)
}

router = APIRouter(prefix="/api", tags=["email actions"], responses=ERRORS)


def _no_content() -> Response:
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/attachments/{attachment_id}", summary="Remove an attachment")
async def delete_attachment(
    attachment_id: UUID, container: ContainerDep, owner: OwnerDep
) -> Response:
    await container.attachments.remove(owner, attachment_id)
    return _no_content()


@router.post("/emails/empty-trash", summary="Delete every email in the trash for good")
async def empty_trash(container: ContainerDep, owner: OwnerDep) -> Response:
    await container.emails.empty_trash(owner)
    return _no_content()


@router.post("/emails/{email_id}/trash", summary="Move an email to the trash")
async def trash_email(email_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.emails.trash(owner, email_id)
    return _no_content()


@router.post("/emails/{email_id}/restore", summary="Move an email back from the trash")
async def restore_email(email_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.emails.restore(owner, email_id)
    return _no_content()


@router.patch("/emails/{email_id}", summary="Change an email's flags, thread status or labels")
async def update_email(
    email_id: UUID, body: UpdateEmailRequest, container: ContainerDep, owner: OwnerDep
) -> Response:
    await container.emails.update_flags(
        owner,
        email_id,
        EmailPatch(body.starred, body.spam, body.thread_status, body.label_ids, body.status),
    )
    return _no_content()


@router.post(
    "/emails/{email_id}/forward",
    status_code=status.HTTP_201_CREATED,
    summary="Forward an email by saving it to the outbox",
)
async def forward_email(
    email_id: UUID, body: ForwardRequest, container: ContainerDep, owner: OwnerDep
) -> OutboxItem:
    row = await container.forward.forward(
        owner, email_id, ForwardTarget(body.to_address, body.note, body.subject, body.body)
    )
    return to_outbox_item(row)


@router.post(
    "/emails/{email_id}/reply",
    status_code=status.HTTP_201_CREATED,
    summary="Save or send a reply that the person wrote, with optional files",
)
async def reply_to_email(
    email_id: UUID,
    container: ContainerDep,
    owner: OwnerDep,
    to_address: Annotated[
        str, Form(alias="toAddress", max_length=ADDRESS_MAX_LENGTH, pattern=ADDRESS_PATTERN)
    ],
    subject: Annotated[str, Form(min_length=1, max_length=FORWARD_SUBJECT_MAX_LENGTH)],
    body: Annotated[str, Form(min_length=1, max_length=FORWARD_BODY_MAX_LENGTH)],
    files: Annotated[list[UploadFile] | None, File()] = None,
) -> OutboxItem:
    uploads = tuple(Upload(file.filename or "", file.read) for file in files or [])
    row = await container.forward.forward(
        owner, email_id, ForwardTarget(to_address, None, subject, body, uploads)
    )
    return to_outbox_item(row)


@router.get("/emails/{email_id}/comments", summary="Comments on an email")
async def list_comments(email_id: UUID, container: ContainerDep, owner: OwnerDep) -> CommentList:
    rows = await container.comments.list_all(owner, email_id)
    return CommentList(comments=[to_comment_view(row) for row in rows])


@router.post(
    "/emails/{email_id}/comments", status_code=status.HTTP_201_CREATED, summary="Add a comment"
)
async def add_comment(
    email_id: UUID, body: CommentRequest, container: ContainerDep, owner: OwnerDep
) -> CommentView:
    return to_comment_view(await container.comments.add(owner, email_id, body.body))


@router.patch("/comments/{comment_id}", summary="Edit a comment")
async def edit_comment(
    comment_id: UUID, body: CommentRequest, container: ContainerDep, owner: OwnerDep
) -> CommentView:
    return to_comment_view(await container.comments.edit(owner, comment_id, body.body))


@router.delete("/comments/{comment_id}", summary="Delete a comment")
async def delete_comment(comment_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.comments.delete(owner, comment_id)
    return _no_content()


@router.post("/emails/{email_id}/translate", summary="Translate an email into a language")
async def translate_email(
    email_id: UUID, body: TranslateRequest, container: ContainerDep, owner: OwnerDep
) -> TranslationView:
    row = await container.translation.translate(owner, email_id, body.language)
    return TranslationView.model_validate(row, from_attributes=True)
