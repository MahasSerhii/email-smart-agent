from typing import Annotated

from fastapi import APIRouter, Query

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.schemas.activity import ActivityEvent, ActivityList
from email_agent.constants.limits import ACTIVITY_MAX_PAGE_SIZE

router = APIRouter(prefix="/api/activity", tags=["activity"])


@router.get("", summary="Events about incoming emails and replies, newest first, one row each")
async def list_activity(
    container: ContainerDep,
    owner: OwnerDep,
    page: Annotated[int, Query(ge=0)] = 0,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=ACTIVITY_MAX_PAGE_SIZE)] = 10,
) -> ActivityList:
    result = await container.activity.page(owner, page, page_size)
    return ActivityList(
        items=[ActivityEvent.model_validate(row) for row in result.items], total=result.total
    )
