from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class MailSettings:
    host: str
    port: int
    username: str
    password: str
    folder: str
    drafts_folder: str


@dataclass(frozen=True)
class FetchedMail:
    uid: int
    raw: bytes


@dataclass(frozen=True)
class MailPeriod:
    since: date | None = None
    until: date | None = None

    @property
    def is_set(self) -> bool:
        return self.since is not None or self.until is not None


@dataclass(frozen=True)
class FetchResult:
    uid_validity: int
    messages: list[FetchedMail]


@dataclass(frozen=True)
class MailAttachment:
    filename: str
    content_type: str
    data: bytes


@dataclass(frozen=True)
class DraftMessage:
    to_address: str
    from_address: str
    subject: str
    body: str
    in_reply_to: str | None
    references: tuple[str, ...] = ()
    attachments: tuple[MailAttachment, ...] = ()


class MailClient(ABC):
    @abstractmethod
    async def check(self, settings: MailSettings) -> None: ...

    @abstractmethod
    async def fetch_new(
        self,
        settings: MailSettings,
        after_uid: int,
        uid_validity: int | None,
        limit: int,
        period: MailPeriod,
    ) -> FetchResult: ...

    @abstractmethod
    async def save_draft(self, settings: MailSettings, draft: DraftMessage) -> None: ...

    @abstractmethod
    async def send(self, settings: MailSettings, message: DraftMessage) -> None: ...
