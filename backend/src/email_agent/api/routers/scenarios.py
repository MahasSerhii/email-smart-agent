from uuid import UUID

from fastapi import APIRouter, Response, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_scenario_view
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.scenarios import (
    ScenarioList,
    ScenarioRequest,
    ScenarioTestResult,
    ScenarioView,
)
from email_agent.constants.limits import OBSERVATION_MAX_CHARS
from email_agent.services.scenarios_service import ScenarioInput
from email_agent.utils.text_util import truncate

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409, 503)
}

router = APIRouter(prefix="/api/scenarios", tags=["scenarios"], responses=ERRORS)


def _input(body: ScenarioRequest) -> ScenarioInput:
    return ScenarioInput(
        name=body.name,
        kind=body.kind,
        enabled=body.enabled,
        url=body.url,
        auth_header=body.auth_header,
        auth_secret=body.auth_secret,
        categories=body.categories,
        urgencies=body.urgencies,
        languages=body.languages,
        mailbox_id=body.mailbox_id,
        keyword=body.keyword,
    )


@router.get("", summary="Your API scenarios")
async def list_scenarios(container: ContainerDep, owner: OwnerDep) -> ScenarioList:
    rows = await container.scenarios.list_all(owner)
    return ScenarioList(scenarios=[to_scenario_view(row) for row in rows])


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a scenario")
async def create_scenario(
    body: ScenarioRequest, container: ContainerDep, owner: OwnerDep
) -> ScenarioView:
    return to_scenario_view(await container.scenarios.create(owner, _input(body)))


@router.put("/{scenario_id}", summary="Replace a scenario (the secret is kept when omitted)")
async def update_scenario(
    scenario_id: UUID, body: ScenarioRequest, container: ContainerDep, owner: OwnerDep
) -> ScenarioView:
    return to_scenario_view(await container.scenarios.update(owner, scenario_id, _input(body)))


@router.delete(
    "/{scenario_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a scenario"
)
async def delete_scenario(scenario_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.scenarios.delete(owner, scenario_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{scenario_id}/test", summary="Run a fetch scenario once with sample data")
async def test_scenario(
    scenario_id: UUID, container: ContainerDep, owner: OwnerDep
) -> ScenarioTestResult:
    outcome = await container.scenarios.test(owner, scenario_id)
    return ScenarioTestResult(
        ok=outcome.ok, status=outcome.status, result=truncate(outcome.text, OBSERVATION_MAX_CHARS)
    )
