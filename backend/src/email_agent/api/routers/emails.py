from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, Response, UploadFile, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_attachment_view, to_email_detail, to_email_summary
from email_agent.api.schemas.email import (
    AttachmentList,
    CreatedEmails,
    CreateEmailRequest,
    EmailDetail,
    EmailList,
    RunOptionsRequest,
)
from email_agent.api.schemas.errors import ErrorBody
from email_agent.constants.enums import EmailSource, EmailStatus, EmailView
from email_agent.constants.limits import INSTRUCTION_MAX_LENGTH, SEARCH_MAX_LENGTH
from email_agent.constants.sorting import EmailSort, SortOrder
from email_agent.models.email_filters import EmailFilters
from email_agent.models.email_query import EmailQuery
from email_agent.models.upload import Upload
from email_agent.services.emails_service import RunOptions

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409, 413, 415, 422)
}

router = APIRouter(prefix="/api/emails", tags=["emails"], responses=ERRORS)


def _options(request: RunOptionsRequest, mailbox_id: UUID | None = None) -> RunOptions:
    return RunOptions(
        tone_id=request.tone_id,
        instruction=request.instruction,
        mailbox_id=mailbox_id,
        reference_urls=tuple(request.reference_urls),
    )


@router.post("", status_code=status.HTTP_201_CREATED, summary="Submit a pasted email")
async def create_email(
    body: CreateEmailRequest, container: ContainerDep, owner: OwnerDep
) -> CreatedEmails:
    email_id = await container.emails.submit(
        owner, body.raw, EmailSource.PASTE, _options(body, body.mailbox_id)
    )
    return CreatedEmails(email_ids=[email_id])


@router.post("/upload", status_code=status.HTTP_201_CREATED, summary="Upload an .eml file")
async def upload_email(
    container: ContainerDep,
    owner: OwnerDep,
    file: Annotated[UploadFile, File()],
    tone_id: Annotated[UUID | None, Form(alias="toneId")] = None,
    mailbox_id: Annotated[UUID | None, Form(alias="mailboxId")] = None,
    instruction: Annotated[str | None, Form(max_length=INSTRUCTION_MAX_LENGTH)] = None,
    reference_urls: Annotated[list[str] | None, Form(alias="referenceUrls")] = None,
) -> CreatedEmails:
    upload = Upload(filename=file.filename or "", read=file.read)
    options = RunOptions(
        tone_id=tone_id,
        instruction=instruction,
        mailbox_id=mailbox_id,
        reference_urls=tuple(reference_urls or ()),
    )
    email_id = await container.emails.submit_upload(owner, upload, options)
    return CreatedEmails(email_ids=[email_id])


@router.post(
    "/compose",
    status_code=status.HTTP_201_CREATED,
    summary="Submit an email with attachments (PDF, DOCX, text, images)",
)
async def compose_email(
    container: ContainerDep,
    owner: OwnerDep,
    raw: Annotated[str, Form()],
    files: Annotated[list[UploadFile] | None, File()] = None,
    tone_id: Annotated[UUID | None, Form(alias="toneId")] = None,
    mailbox_id: Annotated[UUID | None, Form(alias="mailboxId")] = None,
    instruction: Annotated[str | None, Form(max_length=INSTRUCTION_MAX_LENGTH)] = None,
    reference_urls: Annotated[list[str] | None, Form(alias="referenceUrls")] = None,
) -> CreatedEmails:
    options = RunOptions(
        tone_id=tone_id,
        instruction=instruction,
        mailbox_id=mailbox_id,
        reference_urls=tuple(reference_urls or ()),
    )
    uploads = [Upload(file.filename or "", file.read) for file in files or []]
    email_id = await container.emails.submit(owner, raw, EmailSource.PASTE, options, uploads)
    return CreatedEmails(email_ids=[email_id])


@router.post(
    "/{email_id}/attachments",
    status_code=status.HTTP_201_CREATED,
    summary="Attach files to an email (used by the next run)",
)
async def add_attachments(
    email_id: UUID,
    container: ContainerDep,
    owner: OwnerDep,
    files: Annotated[list[UploadFile], File()],
) -> AttachmentList:
    uploads = [Upload(file.filename or "", file.read) for file in files]
    rows = await container.attachments.add(owner, email_id, uploads)
    return AttachmentList(attachments=[to_attachment_view(row) for row in rows])


@router.post(
    "/demo", status_code=status.HTTP_201_CREATED, summary="Load the demo data sources and emails"
)
async def load_demo(container: ContainerDep, owner: OwnerDep) -> CreatedEmails:
    ids = await container.demo.load(owner, RunOptions())
    return CreatedEmails(email_ids=ids)


@router.get("", summary="List your emails with run and draft status")
async def list_emails(
    container: ContainerDep,
    owner: OwnerDep,
    view: Annotated[EmailView, Query()] = EmailView.INBOX,
    mailbox_id: Annotated[UUID | None, Query(alias="mailboxId")] = None,
    label_id: Annotated[UUID | None, Query(alias="labelId")] = None,
    q: Annotated[str | None, Query(max_length=SEARCH_MAX_LENGTH)] = None,
    sort: Annotated[EmailSort, Query()] = EmailSort.RECEIVED,
    order: Annotated[SortOrder, Query()] = SortOrder.DESC,
    status_filter: Annotated[EmailStatus | None, Query(alias="status")] = None,
    sender: Annotated[str | None, Query(alias="from", max_length=SEARCH_MAX_LENGTH)] = None,
    subject: Annotated[str | None, Query(max_length=SEARCH_MAX_LENGTH)] = None,
    has_words: Annotated[str | None, Query(alias="has", max_length=SEARCH_MAX_LENGTH)] = None,
    not_words: Annotated[str | None, Query(alias="without", max_length=SEARCH_MAX_LENGTH)] = None,
    min_size: Annotated[int | None, Query(alias="minSize", ge=0)] = None,
    max_size: Annotated[int | None, Query(alias="maxSize", ge=0)] = None,
    date_from: Annotated[date | None, Query(alias="dateFrom")] = None,
    date_to: Annotated[date | None, Query(alias="dateTo")] = None,
    has_attachment: Annotated[bool, Query(alias="hasAttachment")] = False,
) -> EmailList:
    filters = EmailFilters(
        sender,
        subject,
        has_words,
        not_words,
        min_size,
        max_size,
        date_from,
        date_to,
        has_attachment,
    )
    query = EmailQuery(view, mailbox_id, label_id, q, sort, order, status_filter, filters)
    rows = await container.emails.list_all(owner, query)
    return EmailList(emails=[to_email_summary(row) for row in rows])


@router.get("/{email_id}", summary="One email with steps, draft and audit log")
async def email_detail(email_id: UUID, container: ContainerDep, owner: OwnerDep) -> EmailDetail:
    data = await container.emails.detail(owner, email_id)
    return to_email_detail(data, await container.priority.evaluate(owner, data.email))


@router.post(
    "/{email_id}/rerun",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Run the agent again with another tone or instruction",
)
async def rerun_email(
    email_id: UUID, body: RunOptionsRequest, container: ContainerDep, owner: OwnerDep
) -> Response:
    await container.emails.rerun(owner, email_id, _options(body))
    return Response(status_code=status.HTTP_202_ACCEPTED)


@router.delete(
    "/{email_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an email with its runs, drafts and audit log",
)
async def delete_email(email_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.emails.remove(owner, email_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
