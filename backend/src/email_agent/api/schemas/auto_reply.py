from email_agent.api.schemas.base import ApiModel


class AutoReplyView(ApiModel):
    enabled: bool


class SetAutoReplyRequest(ApiModel):
    enabled: bool
