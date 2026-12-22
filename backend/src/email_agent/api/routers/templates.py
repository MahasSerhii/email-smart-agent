from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_template_view
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.templates import (
    CreateTemplateRequest,
    TemplateList,
    TemplateView,
    UpdateTemplateRequest,
)
from email_agent.constants.enums import TemplateKind
from email_agent.services.templates_service import TemplatePatch

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409)
}

router = APIRouter(prefix="/api/templates", tags=["templates"], responses=ERRORS)


@router.get("", summary="Tone and instruction templates")
async def list_templates(
    container: ContainerDep, owner: OwnerDep, kind: Annotated[TemplateKind | None, Query()] = None
) -> TemplateList:
    rows = await container.templates.list_all(owner, kind)
    return TemplateList(templates=[to_template_view(row) for row in rows])


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a template")
async def create_template(
    body: CreateTemplateRequest, container: ContainerDep, owner: OwnerDep
) -> TemplateView:
    row = await container.templates.create(
        owner,
        body.kind,
        body.name,
        body.content,
        body.triggers,
        body.label_id,
        body.reply_text,
        body.reply_text_enabled,
    )
    return to_template_view(row)


@router.patch("/{template_id}", summary="Rename, edit, hide or show a template")
async def update_template(
    template_id: UUID, body: UpdateTemplateRequest, container: ContainerDep, owner: OwnerDep
) -> TemplateView:
    patch = TemplatePatch(
        name=body.name,
        content=body.content,
        enabled=body.enabled,
        triggers=body.triggers,
        label_id=body.label_id,
        label_set="label_id" in body.model_fields_set,
        reply_text=body.reply_text,
        reply_text_enabled=body.reply_text_enabled,
    )
    return to_template_view(await container.templates.update(owner, template_id, patch))


@router.put("/{template_id}/default", summary="Use this template for all new replies")
async def set_default_template(
    template_id: UUID, container: ContainerDep, owner: OwnerDep
) -> TemplateView:
    return to_template_view(await container.templates.set_default(owner, template_id, True))


@router.delete(
    "/{template_id}/default",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Stop using this template as the default",
)
async def clear_default_template(
    template_id: UUID, container: ContainerDep, owner: OwnerDep
) -> Response:
    await container.templates.set_default(owner, template_id, False)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete(
    "/{template_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a template"
)
async def delete_template(template_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.templates.delete(owner, template_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
