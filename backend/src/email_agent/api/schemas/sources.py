from typing import Annotated
from uuid import UUID

from pydantic import BeforeValidator, Field

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import SourceKind
from email_agent.constants.limits import (
    ATTACHMENT_TEXT_MAX_CHARS,
    SOURCE_NAME_MAX_LENGTH,
    SOURCE_URL_MAX_LENGTH,
)
from email_agent.utils.url_scheme import with_scheme


class SourceView(ApiModel):
    id: UUID
    name: str
    filename: str
    content_type: str
    kind: SourceKind
    size_bytes: int
    chars: int
    enabled: bool
    created_at: UtcDatetime


class SourceList(ApiModel):
    sources: list[SourceView]


class SourceUseView(ApiModel):
    id: UUID
    name: str
    kind: SourceKind


class AddSourceUrlRequest(ApiModel):
    url: Annotated[
        str,
        BeforeValidator(with_scheme),
        Field(min_length=8, max_length=SOURCE_URL_MAX_LENGTH, pattern=r"^https?://\S+$"),
    ]


class SetSourceEnabledRequest(ApiModel):
    enabled: bool


class SourceDetailView(SourceView):
    text: str


class EditSourceRequest(ApiModel):
    name: str = Field(min_length=1, max_length=SOURCE_NAME_MAX_LENGTH)
    text: str = Field(min_length=1, max_length=ATTACHMENT_TEXT_MAX_CHARS)
