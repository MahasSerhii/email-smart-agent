from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import LabelColor
from email_agent.constants.limits import NAME_MAX_LENGTH


class LabelView(ApiModel):
    id: UUID
    name: str
    color: LabelColor


class LabelList(ApiModel):
    labels: list[LabelView]


class CreateLabelRequest(ApiModel):
    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)
    color: LabelColor = LabelColor.BLUE


class UpdateLabelRequest(ApiModel):
    name: str | None = Field(default=None, min_length=1, max_length=NAME_MAX_LENGTH)
    color: LabelColor | None = None
