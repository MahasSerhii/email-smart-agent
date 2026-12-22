from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import Locale
from email_agent.constants.limits import (
    POLICY_MAX_LENGTH,
    SCREENING_MAX_ITEMS,
    SIGN_OFF_MAX_LENGTH,
)


class ScreeningRulesView(ApiModel):
    ignore_keywords: list[str] = Field(max_length=SCREENING_MAX_ITEMS)
    ignore_domains: list[str] = Field(max_length=SCREENING_MAX_ITEMS)
    accept_keywords: list[str] = Field(max_length=SCREENING_MAX_ITEMS)
    accept_domains: list[str] = Field(max_length=SCREENING_MAX_ITEMS)


class AgentPolicyView(ApiModel):
    prompt: str = Field(max_length=POLICY_MAX_LENGTH)
    reply_language: Locale | None
    rules: ScreeningRulesView
    sign_off: str = Field(default="", max_length=SIGN_OFF_MAX_LENGTH)
    strict_facts: bool = True
