from typing import Annotated
from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import LabelColor, PriorityRuleKind
from email_agent.constants.limits import (
    KEYWORD_MAX_LENGTH,
    MAX_KEYWORDS,
    MAX_LEVEL_SCORE,
    MAX_RULE_SCORE,
    MIN_RULE_SCORE,
    NAME_MAX_LENGTH,
)

Keyword = Annotated[str, Field(min_length=1, max_length=KEYWORD_MAX_LENGTH)]
RuleScore = Annotated[int, Field(ge=MIN_RULE_SCORE, le=MAX_RULE_SCORE)]
LevelScore = Annotated[int, Field(ge=0, le=MAX_LEVEL_SCORE)]
RuleName = Annotated[str, Field(min_length=1, max_length=NAME_MAX_LENGTH)]


class PriorityRuleView(ApiModel):
    id: UUID
    kind: PriorityRuleKind
    name: str
    score: int
    keywords: list[str]
    enabled: bool


class PriorityLevelView(ApiModel):
    id: UUID
    name: str
    color: LabelColor
    min_score: int


class PrioritySettingsView(ApiModel):
    rules: list[PriorityRuleView]
    levels: list[PriorityLevelView]


class CreateRuleRequest(ApiModel):
    kind: PriorityRuleKind
    name: RuleName
    score: RuleScore
    keywords: list[Keyword] = Field(default_factory=list, max_length=MAX_KEYWORDS)
    enabled: bool = True


class UpdateRuleRequest(ApiModel):
    kind: PriorityRuleKind | None = None
    name: RuleName | None = None
    score: RuleScore | None = None
    keywords: list[Keyword] | None = Field(default=None, max_length=MAX_KEYWORDS)
    enabled: bool | None = None


class CreateLevelRequest(ApiModel):
    name: RuleName
    color: LabelColor = LabelColor.BLUE
    min_score: LevelScore


class UpdateLevelRequest(ApiModel):
    name: RuleName | None = None
    color: LabelColor | None = None
    min_score: LevelScore | None = None


class PriorityReasonView(ApiModel):
    rule_id: UUID
    name: str
    score: int


class PriorityView(ApiModel):
    score: int
    level: PriorityLevelView | None
    reasons: list[PriorityReasonView]
