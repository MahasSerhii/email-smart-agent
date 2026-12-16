from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import EmailCategory, ScenarioKind, Urgency


class ScenarioRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    name: str
    kind: ScenarioKind
    enabled: bool
    url: str
    auth_header: str | None
    auth_secret_enc: str | None
    categories: list[EmailCategory]
    urgencies: list[Urgency]
    languages: list[str]
    mailbox_id: UUID | None
    keyword: str
