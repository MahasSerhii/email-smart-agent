from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import EmailCategory, ScenarioKind, Urgency
from email_agent.constants.limits import (
    NAME_MAX_LENGTH,
    SCENARIO_HEADER_MAX_LENGTH,
    SCENARIO_KEYWORD_MAX_LENGTH,
    SCENARIO_SECRET_MAX_LENGTH,
    SCENARIO_URL_MAX_LENGTH,
)

LANGUAGE_PATTERN = r"^[a-z]{2}$"
MAX_LANGUAGES = 10


class ScenarioView(ApiModel):
    id: UUID
    name: str
    kind: ScenarioKind
    enabled: bool
    url: str
    auth_header: str | None
    has_secret: bool
    categories: list[EmailCategory]
    urgencies: list[Urgency]
    languages: list[str]
    mailbox_id: UUID | None
    keyword: str


class ScenarioList(ApiModel):
    scenarios: list[ScenarioView]


class ScenarioRequest(ApiModel):
    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)
    kind: ScenarioKind
    enabled: bool = True
    url: str = Field(min_length=1, max_length=SCENARIO_URL_MAX_LENGTH)
    auth_header: str | None = Field(default=None, max_length=SCENARIO_HEADER_MAX_LENGTH)
    auth_secret: str | None = Field(default=None, max_length=SCENARIO_SECRET_MAX_LENGTH)
    categories: list[EmailCategory] = Field(default_factory=list, max_length=len(EmailCategory))
    urgencies: list[Urgency] = Field(default_factory=list, max_length=len(Urgency))
    languages: list[str] = Field(default_factory=list, max_length=MAX_LANGUAGES)
    mailbox_id: UUID | None = None
    keyword: str = Field(default="", max_length=SCENARIO_KEYWORD_MAX_LENGTH)


class ScenarioTestResult(ApiModel):
    ok: bool
    status: int | None
    result: str
