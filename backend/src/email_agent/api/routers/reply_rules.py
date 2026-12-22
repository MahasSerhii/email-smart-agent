from fastapi import APIRouter, Depends

from email_agent.api.deps import ContainerDep, get_owner_id
from email_agent.api.schemas.reply_rules import ReplyRulesView, SetReplyRulesRequest
from email_agent.services.reply_rules_service import ReplyRules

router = APIRouter(
    prefix="/api/reply-rules",
    tags=["reply-rules"],
    dependencies=[Depends(get_owner_id)],
)


def _view(rules: ReplyRules) -> ReplyRulesView:
    return ReplyRulesView(require_data=rules.require_data, holding_reply=rules.holding_reply)


@router.get("", summary="Whether the agent may reply without data and what it does instead")
async def get_reply_rules(container: ContainerDep) -> ReplyRulesView:
    return _view(await container.reply_rules.current())


@router.put("", summary="Set how the agent behaves when it finds no data to answer from")
async def put_reply_rules(body: SetReplyRulesRequest, container: ContainerDep) -> ReplyRulesView:
    return _view(await container.reply_rules.update(body.require_data, body.holding_reply))
