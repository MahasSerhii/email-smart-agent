from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import Locale
from email_agent.constants.limits import COMMENT_MAX_LENGTH


class CommentView(ApiModel):
    id: UUID
    body: str
    created_at: UtcDatetime
    updated_at: UtcDatetime | None


class CommentList(ApiModel):
    comments: list[CommentView]


class CommentRequest(ApiModel):
    body: str = Field(min_length=1, max_length=COMMENT_MAX_LENGTH)


class TranslateRequest(ApiModel):
    language: Locale


class TranslationView(ApiModel):
    language: Locale
    subject: str
    body: str
