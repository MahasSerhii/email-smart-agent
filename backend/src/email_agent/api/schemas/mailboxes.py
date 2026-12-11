from datetime import date
from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import ErrorCode, MailProvider
from email_agent.constants.limits import (
    MAIL_FOLDER_MAX_LENGTH,
    MAIL_HOST_MAX_LENGTH,
    MAIL_PASSWORD_MAX_LENGTH,
    MAIL_USER_MAX_LENGTH,
    MAX_PORT,
    NAME_MAX_LENGTH,
)


class ConnectionView(ApiModel):
    provider: MailProvider
    host: str
    port: int
    username: str
    folder: str
    drafts_folder: str
    last_synced_at: UtcDatetime | None
    last_error: ErrorCode | None


class ConnectionRequest(ApiModel):
    provider: MailProvider
    host: str = Field(min_length=1, max_length=MAIL_HOST_MAX_LENGTH)
    port: int = Field(gt=0, le=MAX_PORT)
    username: str = Field(min_length=1, max_length=MAIL_USER_MAX_LENGTH)
    password: str | None = Field(default=None, min_length=1, max_length=MAIL_PASSWORD_MAX_LENGTH)
    folder: str = Field(min_length=1, max_length=MAIL_FOLDER_MAX_LENGTH)
    drafts_folder: str = Field(min_length=1, max_length=MAIL_FOLDER_MAX_LENGTH)


class SyncRequest(ApiModel):
    since: date | None = None
    until: date | None = None


class SyncResultView(ApiModel):
    fetched: int
    limit_reached: bool


class MailboxView(ApiModel):
    id: UUID
    name: str
    enabled: bool
    connection: ConnectionView | None = None


class MailboxList(ApiModel):
    mailboxes: list[MailboxView]


class CreateMailboxRequest(ApiModel):
    name: str = Field(min_length=1, max_length=NAME_MAX_LENGTH)


class UpdateMailboxRequest(ApiModel):
    name: str | None = Field(default=None, min_length=1, max_length=NAME_MAX_LENGTH)
    enabled: bool | None = None
