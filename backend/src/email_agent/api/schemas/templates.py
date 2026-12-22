from typing import Annotated
from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import TemplateKind
from email_agent.constants.limits import (
    INSTRUCTION_MAX_LENGTH,
    MAX_TRIGGERS,
    NAME_MAX_LENGTH,
    TRIGGER_MAX_LENGTH,
)

TriggerList = list[Annotated[str, Field(max_length=TRIGGER_MAX_LENGTH)]]


class TemplateView(ApiModel):
    id: UUID
    kind: TemplateKind
    name: str
    content: str
    enabled: bool
    is_default: bool
    triggers: list[str]
    source_ids: list[UUID]
    tone_id: UUID | None
    label_id: UUID | None
    reply_text: str
    reply_text_enabled: bool


class TemplateList(ApiModel):
    templates: list[TemplateView]


class CreateTemplateRequest(ApiModel):
    kind: TemplateKind
    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)
    content: str = Field(min_length=1, max_length=INSTRUCTION_MAX_LENGTH)
    triggers: TriggerList = Field(default_factory=list, max_length=MAX_TRIGGERS)
    label_id: UUID | None = None
    reply_text: str = Field(default="", max_length=INSTRUCTION_MAX_LENGTH)
    reply_text_enabled: bool = False


class UpdateTemplateRequest(ApiModel):
    name: str | None = Field(default=None, min_length=1, max_length=NAME_MAX_LENGTH)
    content: str | None = Field(default=None, min_length=1, max_length=INSTRUCTION_MAX_LENGTH)
    enabled: bool | None = None
    triggers: TriggerList | None = Field(default=None, max_length=MAX_TRIGGERS)
    label_id: UUID | None = None
    reply_text: str | None = Field(default=None, max_length=INSTRUCTION_MAX_LENGTH)
    reply_text_enabled: bool | None = None
