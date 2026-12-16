from email_agent.api.schemas.base import ApiModel
from email_agent.constants.badge_keys import BadgeKey


class BadgeSettingsView(ApiModel):
    hidden: list[BadgeKey]


class SetBadgeSettingsRequest(ApiModel):
    hidden: list[BadgeKey]
