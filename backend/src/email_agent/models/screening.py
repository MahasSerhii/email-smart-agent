from pydantic import BaseModel, ConfigDict, Field

from email_agent.constants.enums import Locale
from email_agent.constants.limits import (
    POLICY_MAX_LENGTH,
    SCREENING_MAX_ITEMS,
    SIGN_OFF_MAX_LENGTH,
)


def _items() -> list[str]:
    return []


class ScreeningRules(BaseModel):
    model_config = ConfigDict(frozen=True)

    ignore_keywords: list[str] = Field(default_factory=_items, max_length=SCREENING_MAX_ITEMS)
    ignore_domains: list[str] = Field(default_factory=_items, max_length=SCREENING_MAX_ITEMS)
    accept_keywords: list[str] = Field(default_factory=_items, max_length=SCREENING_MAX_ITEMS)
    accept_domains: list[str] = Field(default_factory=_items, max_length=SCREENING_MAX_ITEMS)


class AgentPolicy(BaseModel):
    model_config = ConfigDict(frozen=True)

    prompt: str = Field(default="", max_length=POLICY_MAX_LENGTH)
    reply_language: Locale | None = None
    rules: ScreeningRules = Field(default_factory=ScreeningRules)
    sign_off: str = Field(default="", max_length=SIGN_OFF_MAX_LENGTH)
    strict_facts: bool = True
