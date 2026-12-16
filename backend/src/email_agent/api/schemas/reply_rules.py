from email_agent.api.schemas.base import ApiModel


class ReplyRulesView(ApiModel):
    require_data: bool
    holding_reply: bool


class SetReplyRulesRequest(ApiModel):
    require_data: bool
    holding_reply: bool
