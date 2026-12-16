from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Response, UploadFile, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_source_detail, to_source_view
from email_agent.api.schemas.sources import (
    AddSourceUrlRequest,
    EditSourceRequest,
    SetSourceEnabledRequest,
    SourceDetailView,
    SourceList,
    SourceView,
)
from email_agent.models.upload import Upload

router = APIRouter(prefix="/api/sources", tags=["sources"])


@router.get("", summary="The files the agent can use to answer")
async def list_sources(container: ContainerDep, owner: OwnerDep) -> SourceList:
    rows = await container.sources.list_all(owner)
    return SourceList(sources=[to_source_view(row) for row in rows])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    summary="Add PDF, Word, Excel, text or image files as data sources",
)
async def add_sources(
    container: ContainerDep, owner: OwnerDep, files: Annotated[list[UploadFile], File()]
) -> SourceList:
    uploads = [Upload(file.filename or "", file.read) for file in files]
    await container.sources.add(owner, uploads)
    rows = await container.sources.list_all(owner)
    return SourceList(sources=[to_source_view(row) for row in rows])


@router.post(
    "/url",
    status_code=status.HTTP_201_CREATED,
    summary="Read a web page and keep its text as a data source",
)
async def add_source_url(
    body: AddSourceUrlRequest, container: ContainerDep, owner: OwnerDep
) -> SourceView:
    return to_source_view(await container.sources.add_page(owner, body.url))


@router.get("/{source_id}", summary="The text the agent reads from a data source")
async def get_source(source_id: UUID, container: ContainerDep, owner: OwnerDep) -> SourceDetailView:
    return to_source_detail(await container.sources.detail(owner, source_id))


@router.put("/{source_id}", summary="Rename a data source and edit its text")
async def edit_source(
    source_id: UUID, body: EditSourceRequest, container: ContainerDep, owner: OwnerDep
) -> SourceDetailView:
    return to_source_detail(await container.sources.edit(owner, source_id, body.name, body.text))


@router.patch("/{source_id}", summary="Turn a data source on or off")
async def set_source_enabled(
    source_id: UUID, body: SetSourceEnabledRequest, container: ContainerDep, owner: OwnerDep
) -> SourceView:
    return to_source_view(await container.sources.set_enabled(owner, source_id, body.enabled))


@router.delete("/{source_id}", summary="Remove a data source")
async def delete_source(source_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.sources.remove(owner, source_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
