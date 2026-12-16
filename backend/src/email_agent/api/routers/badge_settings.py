from fastapi import APIRouter

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.schemas.badge_settings import BadgeSettingsView, SetBadgeSettingsRequest

router = APIRouter(prefix="/api/badge-settings", tags=["badges"])


@router.get("", summary="Which system badges are hidden in the email list")
async def get_badge_settings(container: ContainerDep, owner: OwnerDep) -> BadgeSettingsView:
    return BadgeSettingsView(hidden=await container.badge_settings.hidden(owner))


@router.put("", summary="Choose which system badges are hidden in the email list")
async def put_badge_settings(
    body: SetBadgeSettingsRequest, container: ContainerDep, owner: OwnerDep
) -> BadgeSettingsView:
    return BadgeSettingsView(hidden=await container.badge_settings.set_hidden(owner, body.hidden))
