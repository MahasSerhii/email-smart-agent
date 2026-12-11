from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, UploadFile

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_meta, to_outbox_item, to_overview_view, to_usage_summary
from email_agent.api.schemas.misc import HealthStatus, TranscribeResponse
from email_agent.api.schemas.outbox import MetaResponse, OutboxList
from email_agent.api.schemas.overview import OverviewView
from email_agent.api.schemas.usage import UsageSummary
from email_agent.constants.enums import Locale

router = APIRouter(prefix="/api")


@router.get("/meta", tags=["meta"], summary="Limits, model and sending flag")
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


@router.get("/usage", tags=["usage"], summary="Token and cost totals for today and this month")
async def usage(container: ContainerDep) -> UsageSummary:
    return to_usage_summary(await container.usage.summary())


@router.get("/health", tags=["health"], summary="Service and database status")
async def health(container: ContainerDep) -> HealthStatus:
    database = await container.db.ping()
    return HealthStatus(status="ok" if database else "degraded", database=database)


@router.post(
    "/voice/transcribe", tags=["voice"], status_code=201, summary="Transcribe a short clip"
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
