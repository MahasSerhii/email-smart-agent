from fastapi import APIRouter

from email_agent.api.deps import ContainerDep
from email_agent.api.schemas.auto_reply import AutoReplyView, SetAutoReplyRequest

router = APIRouter(prefix="/api/auto-reply", tags=["auto-reply"])


@router.get("", summary="Whether the agent sends its replies on its own")
async def get_auto_reply(container: ContainerDep) -> AutoReplyView:
    return AutoReplyView(enabled=await container.auto_reply.is_enabled())


@router.put("", summary="Turn automatic replies on or off; each one waits for the stop window")
async def put_auto_reply(body: SetAutoReplyRequest, container: ContainerDep) -> AutoReplyView:
    return AutoReplyView(enabled=await container.auto_reply.set_enabled(body.enabled))
