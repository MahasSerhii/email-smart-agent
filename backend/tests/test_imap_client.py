import imaplib
from datetime import date

import pytest

from email_agent.integration_exceptions import MailAuthFailedError, MailConnectionFailedError
from email_agent.models.mail import DraftMessage, MailPeriod, MailSettings
from email_agent.providers.imap_client import ImapMailClient

SETTINGS = MailSettings("imap.example.com", 993, "me@example.com", "pw", "INBOX", "Drafts")
NO_PERIOD = MailPeriod()
RAW = b"From: a@b.c\r\nSubject: Hi\r\n\r\nBody"


class FakeImap:
    instance: "FakeImap | None" = None
    fail_login = False
    drafts_ok = True

    def __init__(self, *_args: object, **_kwargs: object) -> None:
        self.untagged_responses = {"OK": [b"[UIDVALIDITY 42] UIDs valid"]}
        self.appended: list[bytes] = []
        self.searches: list[tuple[str, ...]] = []
        self.logged_out = False
        FakeImap.instance = self

    def login(self, user: str, password: str) -> tuple[str, list[bytes]]:
        if FakeImap.fail_login:
            raise imaplib.IMAP4.error("AUTHENTICATIONFAILED")
        return "OK", []

    def select(self, folder: str, readonly: bool) -> tuple[str, list[bytes]]:
        return "OK", [b"3"]

    def uid(self, command: str, *args: str) -> tuple[str, list[object]]:
        if command == "SEARCH":
            self.searches.append(args)
            return "OK", [b"3 5 9"]
        return "OK", [(b"1 (UID 1)", RAW), b")"]

    def append(self, folder: str, flags: str, date: str, message: bytes) -> tuple[str, list[bytes]]:
        self.appended.append(message)
        return ("OK" if FakeImap.drafts_ok else "NO"), []

    def logout(self) -> None:
        self.logged_out = True


@pytest.fixture(autouse=True)
def fake_imap(monkeypatch: pytest.MonkeyPatch) -> None:
    FakeImap.fail_login = False
    FakeImap.drafts_ok = True
    monkeypatch.setattr(imaplib, "IMAP4_SSL", FakeImap)


async def test_fetches_only_new_messages_newest_first_limit() -> None:
    result = await ImapMailClient().fetch_new(SETTINGS, 3, 42, 5, NO_PERIOD)
    assert [m.uid for m in result.messages] == [5, 9]
    assert result.uid_validity == 42
    assert result.messages[0].raw == RAW
    assert FakeImap.instance is not None
    assert FakeImap.instance.logged_out


async def test_changed_uid_validity_starts_over() -> None:
    result = await ImapMailClient().fetch_new(SETTINGS, 9, 7, 10, NO_PERIOD)
    assert [m.uid for m in result.messages] == [3, 5, 9]


async def test_limit_keeps_the_newest() -> None:
    result = await ImapMailClient().fetch_new(SETTINGS, 0, None, 2, NO_PERIOD)
    assert [m.uid for m in result.messages] == [5, 9]


async def test_bad_login_is_an_auth_error() -> None:
    FakeImap.fail_login = True
    with pytest.raises(MailAuthFailedError):
        await ImapMailClient().check(SETTINGS)


async def test_network_failure_is_a_connection_error(monkeypatch: pytest.MonkeyPatch) -> None:
    def refuse(*_args: object, **_kwargs: object) -> FakeImap:
        raise ConnectionRefusedError

    monkeypatch.setattr(imaplib, "IMAP4_SSL", refuse)
    with pytest.raises(MailConnectionFailedError):
        await ImapMailClient().check(SETTINGS)


async def test_draft_is_appended_with_headers() -> None:
    draft = DraftMessage("anna@example.com", "me@example.com", "Re: Hi", "Thanks!", None)
    await ImapMailClient().save_draft(SETTINGS, draft)
    assert FakeImap.instance is not None
    saved = FakeImap.instance.appended[0].decode()
    assert "To: anna@example.com" in saved
    assert "Subject: Re: Hi" in saved


async def test_missing_drafts_folder_is_reported() -> None:
    FakeImap.drafts_ok = False
    draft = DraftMessage("a@b.c", "me@example.com", "Re: Hi", "Thanks!", None)
    with pytest.raises(MailConnectionFailedError):
        await ImapMailClient().save_draft(SETTINGS, draft)


async def test_period_becomes_a_since_before_search_and_ignores_the_last_uid() -> None:
    period = MailPeriod(date(2026, 3, 1), date(2026, 3, 31))
    result = await ImapMailClient().fetch_new(SETTINGS, 9, 42, 10, period)
    assert FakeImap.instance is not None
    assert FakeImap.instance.searches == [("SINCE", "01-Mar-2026", "BEFORE", "01-Apr-2026")]
    assert [m.uid for m in result.messages] == [3, 5, 9]


async def test_open_ended_period_only_sets_one_bound() -> None:
    await ImapMailClient().fetch_new(SETTINGS, 0, None, 10, MailPeriod(since=date(2026, 12, 7)))
    assert FakeImap.instance is not None
    assert FakeImap.instance.searches == [("SINCE", "07-Dec-2026")]


async def test_without_a_period_everything_is_searched() -> None:
    await ImapMailClient().fetch_new(SETTINGS, 0, None, 10, NO_PERIOD)
    assert FakeImap.instance is not None
    assert FakeImap.instance.searches == [("ALL",)]
