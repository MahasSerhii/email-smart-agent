from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import TemplateKind
from email_agent.constants.limits import INSTRUCTION_MAX_LENGTH, NAME_MAX_LENGTH


class TemplateView(ApiModel):
    id: UUID
    kind: TemplateKind
    name: str
    content: str
    enabled: bool
    is_default: bool


class TemplateList(ApiModel):
    templates: list[TemplateView]


class CreateTemplateRequest(ApiModel):
    kind: TemplateKind
    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)
    content: str = Field(min_length=1, max_length=INSTRUCTION_MAX_LENGTH)


class UpdateTemplateRequest(ApiModel):
    name: str | None = Field(default=None, min_length=1, max_length=NAME_MAX_LENGTH)
    content: str | None = Field(default=None, min_length=1, max_length=INSTRUCTION_MAX_LENGTH)
    enabled: bool | None = None
