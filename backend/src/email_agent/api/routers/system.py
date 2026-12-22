from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status

from email_agent.api.deps import ContainerDep, OwnerDep, get_owner_id
from email_agent.api.mappers import to_meta, to_outbox_item, to_overview_view, to_usage_summary
from email_agent.api.schemas.misc import HealthStatus, TranscribeResponse
from email_agent.api.schemas.outbox import MetaResponse, OutboxList
from email_agent.api.schemas.outbox_item import OutboxItem
from email_agent.api.schemas.overview import OverviewView
from email_agent.api.schemas.usage import UsageSummary
from email_agent.constants.enums import Locale

router = APIRouter(prefix="/api")


@router.get(
    "/meta",
    tags=["meta"],
    summary="Limits, model and sending flag",
    dependencies=[Depends(get_owner_id)],
)
async def meta(container: ContainerDep) -> MetaResponse:
    return to_meta(container.meta.meta())


@router.get("/outbox", tags=["meta"], summary="Approved replies waiting in the outbox")
async def outbox(container: ContainerDep, owner: OwnerDep) -> OutboxList:
    rows = await container.meta.list_outbox(owner)
    return OutboxList(items=[to_outbox_item(row) for row in rows])


@router.get(
    "/overview", tags=["overview"], summary="Counts of your emails by state, category and mailbox"
)
async def overview(
    container: ContainerDep,
    owner: OwnerDep,
    mailbox_id: Annotated[UUID | None, Query(alias="mailboxId")] = None,
) -> OverviewView:
    return to_overview_view(await container.overview.get(owner, mailbox_id))


@router.get(
    "/usage",
    tags=["usage"],
    dependencies=[Depends(get_owner_id)],
    summary="Token and cost totals for today and this month",
)
async def usage(container: ContainerDep) -> UsageSummary:
    return to_usage_summary(await container.usage.summary())


@router.get("/health", tags=["health"], summary="Service and database status")
async def health(container: ContainerDep) -> HealthStatus:
    database = await container.db.ping()
    return HealthStatus(status="ok" if database else "degraded", database=database)


@router.post(
    "/voice/transcribe",
    tags=["voice"],
    status_code=201,
    dependencies=[Depends(get_owner_id)],
    summary="Transcribe a short clip",
)
async def transcribe(
    container: ContainerDep,
    audio: Annotated[UploadFile, File()],
    language: Annotated[str, Form()] = Locale.EN,
) -> TranscribeResponse:
    data = await audio.read()
    text = await container.voice.transcribe(
        audio.content_type or "", language, data, audio.filename
    )
    return TranscribeResponse(text=text)


@router.post(
    "/outbox/{outbox_id}/cancel", tags=["meta"], summary="Stop a message before it is sent"
)
async def cancel_outbox(outbox_id: UUID, container: ContainerDep, owner: OwnerDep) -> OutboxItem:
    return to_outbox_item(await container.sender.cancel(owner, outbox_id))


@router.post(
    "/reset",
    tags=["meta"],
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete your emails, templates, labels, sources and settings and start again",
)
async def reset_app(container: ContainerDep, owner: OwnerDep) -> Response:
    await container.reset.reset(owner)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
