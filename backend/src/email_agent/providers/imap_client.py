import asyncio
import imaplib
import re
import ssl
import time
from datetime import date, timedelta
from email.message import EmailMessage

from email_agent.constants.limits import MAIL_TIMEOUT_SECONDS
from email_agent.integration_exceptions import MailAuthFailedError, MailConnectionFailedError
from email_agent.models.mail import (
    DraftMessage,
    FetchedMail,
    FetchResult,
    MailClient,
    MailPeriod,
    MailSettings,
)
from email_agent.providers.smtp_sender import send_message

SSL_PORT = 993
MAX_MESSAGE_BYTES = 200_000
UID_VALIDITY = re.compile(rb"UIDVALIDITY (\d+)")
UID_IN_FETCH = re.compile(rb"UID (\d+)")
OK = "OK"
DRAFT_FLAG = "\\Draft"
IMAP_MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


def _open(settings: MailSettings) -> imaplib.IMAP4:
    context = ssl.create_default_context()
    try:
        if settings.port == SSL_PORT:
            connection: imaplib.IMAP4 = imaplib.IMAP4_SSL(
                settings.host, settings.port, ssl_context=context, timeout=MAIL_TIMEOUT_SECONDS
            )
        else:
            connection = imaplib.IMAP4(settings.host, settings.port, timeout=MAIL_TIMEOUT_SECONDS)
            connection.starttls(ssl_context=context)
        connection.login(settings.username, settings.password)
    except imaplib.IMAP4.error as error:
        raise MailAuthFailedError from error
    except (OSError, ssl.SSLError) as error:
        raise MailConnectionFailedError(type(error).__name__) from error
    return connection


def _uid_validity(connection: imaplib.IMAP4) -> int:
    for line in connection.untagged_responses.get("OK", []):
        raw = line if isinstance(line, bytes) else b" ".join(line)
        match = UID_VALIDITY.search(raw)
        if match:
            return int(match.group(1))
    return 0


def _select(connection: imaplib.IMAP4, folder: str) -> int:
    status, _ = connection.select(f'"{folder}"', readonly=True)
    if status != OK:
        raise MailConnectionFailedError("folder not found")
    return _uid_validity(connection)


def _imap_date(value: date) -> str:
    return f"{value.day:02d}-{IMAP_MONTHS[value.month - 1]}-{value.year}"


def _criteria(period: MailPeriod) -> list[str]:
    criteria: list[str] = []
    if period.since is not None:
        criteria.extend(["SINCE", _imap_date(period.since)])
    if period.until is not None:
        criteria.extend(["BEFORE", _imap_date(period.until + timedelta(days=1))])
    return criteria or ["ALL"]


def _search_uids(connection: imaplib.IMAP4, period: MailPeriod) -> list[int]:
    status, data = connection.uid("SEARCH", *_criteria(period))
    if status != OK or not data or data[0] is None:
        return []
    return sorted(int(value) for value in bytes(data[0]).split())


def _fetch_raw(connection: imaplib.IMAP4, uid: int) -> bytes | None:
    status, data = connection.uid("FETCH", str(uid), f"(BODY.PEEK[]<0.{MAX_MESSAGE_BYTES}>)")
    if status != OK:
        return None
    for part in data:
        if isinstance(part, tuple):
            return bytes(part[1])
    return None


def _fetch_new(
    settings: MailSettings,
    after_uid: int,
    uid_validity: int | None,
    limit: int,
    period: MailPeriod,
) -> FetchResult:
    connection = _open(settings)
    try:
        validity = _select(connection, settings.folder)
        keeps_floor = uid_validity in (None, validity) and not period.is_set
        floor = after_uid if keeps_floor else 0
        fresh = [uid for uid in _search_uids(connection, period) if uid > floor][-limit:]
        messages = [
            FetchedMail(uid, raw)
            for uid in fresh
            if (raw := _fetch_raw(connection, uid)) is not None
        ]
        return FetchResult(validity, messages)
    except imaplib.IMAP4.error as error:
        raise MailConnectionFailedError("protocol error") from error
    finally:
        connection.logout()


def _build(draft: DraftMessage) -> bytes:
    message = EmailMessage()
    message["To"] = draft.to_address
    message["From"] = draft.from_address
    message["Subject"] = draft.subject
    if draft.in_reply_to:
        message["In-Reply-To"] = draft.in_reply_to
    message.set_content(draft.body)
    return message.as_bytes()


def _save_draft(settings: MailSettings, draft: DraftMessage) -> None:
    connection = _open(settings)
    try:
        status, _ = connection.append(
            f'"{settings.drafts_folder}"',
            DRAFT_FLAG,
            imaplib.Time2Internaldate(time.time()),
            _build(draft),
        )
        if status != OK:
            raise MailConnectionFailedError("drafts folder not found")
    except imaplib.IMAP4.error as error:
        raise MailConnectionFailedError("protocol error") from error
    finally:
        connection.logout()


def _check(settings: MailSettings) -> None:
    connection = _open(settings)
    try:
        _select(connection, settings.folder)
    finally:
        connection.logout()


class ImapMailClient(MailClient):
    async def check(self, settings: MailSettings) -> None:
        await asyncio.to_thread(_check, settings)

    async def fetch_new(
        self,
        settings: MailSettings,
        after_uid: int,
        uid_validity: int | None,
        limit: int,
        period: MailPeriod,
    ) -> FetchResult:
        return await asyncio.to_thread(_fetch_new, settings, after_uid, uid_validity, limit, period)

    async def save_draft(self, settings: MailSettings, draft: DraftMessage) -> None:
        await asyncio.to_thread(_save_draft, settings, draft)

    async def send(self, settings: MailSettings, message: DraftMessage) -> None:
        await asyncio.to_thread(send_message, settings, message)
