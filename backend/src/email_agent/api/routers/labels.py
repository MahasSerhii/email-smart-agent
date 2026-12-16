from uuid import UUID

from fastapi import APIRouter, Response, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_label_view
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.labels import (
    CreateLabelRequest,
    LabelList,
    LabelView,
    UpdateLabelRequest,
)

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409)
}

router = APIRouter(prefix="/api/labels", tags=["labels"], responses=ERRORS)


@router.get("", summary="Your labels (custom badges)")
async def list_labels(container: ContainerDep, owner: OwnerDep) -> LabelList:
    rows = await container.labels.list_all(owner)
    return LabelList(labels=[to_label_view(row) for row in rows])


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a label")
async def create_label(
    body: CreateLabelRequest, container: ContainerDep, owner: OwnerDep
) -> LabelView:
    row = await container.labels.create(
        owner, body.name, body.color, body.show_in_sidebar, body.show_in_list
    )
    return to_label_view(row)


@router.patch("/{label_id}", summary="Rename or recolor a label")
async def update_label(
    label_id: UUID, body: UpdateLabelRequest, container: ContainerDep, owner: OwnerDep
) -> LabelView:
    row = await container.labels.update(
        owner, label_id, body.name, body.color, body.show_in_sidebar, body.show_in_list
    )
    return to_label_view(row)


@router.delete("/{label_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a label")
async def delete_label(label_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.labels.delete(owner, label_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
