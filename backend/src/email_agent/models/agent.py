from dataclasses import dataclass, field
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from email_agent.constants.enums import EmailCategory, ToolName, Urgency
from email_agent.constants.limits import (
    DEFAULT_MEETING_MINUTES,
    MAX_MEETING_MINUTES,
    MIN_MEETING_MINUTES,
    OBSERVATION_MAX_CHARS,
    QUERY_MAX_LENGTH,
    QUERY_MIN_LENGTH,
    REASON_MAX_LENGTH,
    REASON_MIN_LENGTH,
)
from email_agent.models.json_types import JsonObject, JsonValue

ISO_DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"
ORDER_ID_PATTERN = r"^[A-Z]{3}-\d{4,8}$"
LANGUAGE_PATTERN = r"^[a-z]{2}$"


class Classification(BaseModel):
    model_config = ConfigDict(frozen=True)

    category: EmailCategory
    urgency: Urgency
    language: str = Field(pattern=LANGUAGE_PATTERN)


class SearchKnowledgeBaseArgs(BaseModel):
    query: str = Field(min_length=QUERY_MIN_LENGTH, max_length=QUERY_MAX_LENGTH)


class CheckCalendarArgs(BaseModel):
    date: str = Field(pattern=ISO_DATE_PATTERN)
    durationMinutes: int = Field(
        default=DEFAULT_MEETING_MINUTES, ge=MIN_MEETING_MINUTES, le=MAX_MEETING_MINUTES
    )


class LookupOrderArgs(BaseModel):
    orderId: str = Field(pattern=ORDER_ID_PATTERN)


class EscalateArgs(BaseModel):
    reason: str = Field(min_length=REASON_MIN_LENGTH, max_length=REASON_MAX_LENGTH)


TOOL_ARG_MODELS: dict[ToolName, type[BaseModel]] = {
    ToolName.SEARCH_KNOWLEDGE_BASE: SearchKnowledgeBaseArgs,
    ToolName.CHECK_CALENDAR: CheckCalendarArgs,
    ToolName.LOOKUP_ORDER: LookupOrderArgs,
    ToolName.ESCALATE_TO_HUMAN: EscalateArgs,
}


class ToolRequest(BaseModel):
    action: str
    tool: str = Field(min_length=1)
    args: dict[str, JsonValue] = Field(default_factory=dict)

    @field_validator("action")
    @classmethod
    def action_is_tool(cls, value: str) -> str:
        if value != "tool":
            message = "action must be tool"
            raise ValueError(message)
        return value


@dataclass(frozen=True)
class ToolCall:
    tool: ToolName
    args: JsonObject


@dataclass(frozen=True)
class ToolOutcome:
    output: JsonObject
    escalation: str | None = None


@dataclass(frozen=True)
class Observation:
    tool: str
    ok: bool
    summary: str
    max_chars: int = OBSERVATION_MAX_CHARS
    grounded: bool = False
    empty: bool = False


@dataclass(frozen=True)
class DraftContent:
    subject: str
    body: str


@dataclass(frozen=True)
class ToolAction:
    tool_name: str
    args: JsonObject


@dataclass(frozen=True)
class DraftAction:
    draft: DraftContent


type AgentAction = ToolAction | DraftAction


@dataclass(frozen=True)
class TimeSlot:
    start: str
    end: str


@dataclass(frozen=True)
class CalendarEvent:
    date: str
    start_minute: int
    end_minute: int


@dataclass
class RunState:
    run_id: UUID
    tokens: int = 0
    cost_usd: float = 0.0
    blocked: int = 0
    calls: set[str] = field(default_factory=set)
    observations: list[Observation] = field(default_factory=list)
