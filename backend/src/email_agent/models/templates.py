from dataclasses import dataclass, field
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import TemplateKind


@dataclass(frozen=True)
class TemplateLinks:
    triggers: list[str] = field(default_factory=list)
    source_ids: list[UUID] = field(default_factory=list)
    tone_id: UUID | None = None
    label_id: UUID | None = None
    reply_text: str = ""
    reply_text_enabled: bool = False


class TemplateRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    kind: TemplateKind
    name: str
    content: str
    enabled: bool
    is_default: bool
    triggers: list[str] = []
    source_ids: list[UUID] = []
    tone_id: UUID | None = None
    label_id: UUID | None = None
    reply_text: str = ""
    reply_text_enabled: bool = False
