from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import Locale
from email_agent.constants.limits import (
    ADDRESS_MAX_LENGTH,
    ADDRESS_PATTERN,
    COMMENT_MAX_LENGTH,
    FORWARD_BODY_MAX_LENGTH,
    FORWARD_NOTE_MAX_LENGTH,
    FORWARD_SUBJECT_MAX_LENGTH,
)


class CommentView(ApiModel):
    id: UUID
    body: str
    created_at: UtcDatetime
    updated_at: UtcDatetime | None


class CommentList(ApiModel):
    comments: list[CommentView]


class CommentRequest(ApiModel):
    body: str = Field(min_length=1, max_length=COMMENT_MAX_LENGTH)


class ForwardRequest(ApiModel):
    to_address: str = Field(max_length=ADDRESS_MAX_LENGTH, pattern=ADDRESS_PATTERN)
    note: str | None = Field(default=None, max_length=FORWARD_NOTE_MAX_LENGTH)
    subject: str | None = Field(default=None, min_length=1, max_length=FORWARD_SUBJECT_MAX_LENGTH)
    body: str | None = Field(default=None, min_length=1, max_length=FORWARD_BODY_MAX_LENGTH)


class TranslateRequest(ApiModel):
    language: Locale


class TranslationView(ApiModel):
    language: Locale
    subject: str
    body: str
