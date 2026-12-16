from uuid import UUID

from fastapi import APIRouter, Response, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_priority_level, to_priority_rule, to_priority_settings
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.priority import (
    CreateLevelRequest,
    CreateRuleRequest,
    PriorityLevelView,
    PriorityRuleView,
    PrioritySettingsView,
    UpdateLevelRequest,
    UpdateRuleRequest,
)
from email_agent.services.priority_service import LevelPatch, RuleInput, RulePatch

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409)
}

router = APIRouter(prefix="/api/priority", tags=["priority"], responses=ERRORS)


@router.get("", summary="Priority rules (with their scores) and priority levels")
async def get_priority(container: ContainerDep, owner: OwnerDep) -> PrioritySettingsView:
    return to_priority_settings(await container.priority.settings(owner))


@router.post("/rules", status_code=status.HTTP_201_CREATED, summary="Add a priority rule")
async def create_rule(
    body: CreateRuleRequest, container: ContainerDep, owner: OwnerDep
) -> PriorityRuleView:
    data = RuleInput(body.kind, body.name, body.score, body.keywords, body.enabled)
    return to_priority_rule(await container.priority.create_rule(owner, data))


@router.patch("/rules/{rule_id}", summary="Change a rule: name, score, words or on/off")
async def update_rule(
    rule_id: UUID, body: UpdateRuleRequest, container: ContainerDep, owner: OwnerDep
) -> PriorityRuleView:
    patch = RulePatch(body.kind, body.name, body.score, body.keywords, body.enabled)
    return to_priority_rule(await container.priority.update_rule(owner, rule_id, patch))


@router.delete("/rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a rule")
async def delete_rule(rule_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.priority.delete_rule(owner, rule_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/levels", status_code=status.HTTP_201_CREATED, summary="Add a priority level")
async def create_level(
    body: CreateLevelRequest, container: ContainerDep, owner: OwnerDep
) -> PriorityLevelView:
    level = await container.priority.create_level(owner, body.name, body.color, body.min_score)
    return to_priority_level(level)


@router.patch("/levels/{level_id}", summary="Rename, recolor or change the minimum score")
async def update_level(
    level_id: UUID, body: UpdateLevelRequest, container: ContainerDep, owner: OwnerDep
) -> PriorityLevelView:
    patch = LevelPatch(body.name, body.color, body.min_score)
    return to_priority_level(await container.priority.update_level(owner, level_id, patch))


@router.delete(
    "/levels/{level_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a level"
)
async def delete_level(level_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.priority.delete_level(owner, level_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
