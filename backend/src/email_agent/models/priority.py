from dataclasses import dataclass
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import LabelColor, PriorityRuleKind


class PriorityRuleRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    kind: PriorityRuleKind
    name: str
    score: int
    keywords: list[str]
    enabled: bool


class PriorityLevelRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    name: str
    color: LabelColor
    min_score: int


@dataclass(frozen=True)
class PriorityFacts:
    text: str
    age_hours: float
    sender_rank_today: int
    has_attachment: bool


@dataclass(frozen=True)
class PriorityReason:
    rule_id: UUID
    name: str
    score: int


@dataclass(frozen=True)
class PriorityResult:
    score: int
    level: PriorityLevelRow | None
    reasons: list[PriorityReason]
