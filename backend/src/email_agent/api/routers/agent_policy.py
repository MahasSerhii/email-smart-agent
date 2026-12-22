from fastapi import APIRouter, Depends

from email_agent.api.deps import ContainerDep, get_owner_id
from email_agent.api.schemas.agent_policy import AgentPolicyView
from email_agent.models.screening import AgentPolicy, ScreeningRules

router = APIRouter(
    prefix="/api/agent-policy",
    tags=["agent-policy"],
    dependencies=[Depends(get_owner_id)],
)


def _view(policy: AgentPolicy) -> AgentPolicyView:
    return AgentPolicyView.model_validate(policy.model_dump())


@router.get("", summary="The general prompt and the ignore and accept filters")
async def get_agent_policy(container: ContainerDep) -> AgentPolicyView:
    return _view(await container.policy.current())


@router.put("", summary="Save the general prompt and the ignore and accept filters")
async def put_agent_policy(body: AgentPolicyView, container: ContainerDep) -> AgentPolicyView:
    rules = ScreeningRules.model_validate(body.rules.model_dump())
    return _view(
        await container.policy.update(
            body.prompt, body.reply_language, rules, body.sign_off, body.strict_facts
        )
    )
