from collections.abc import AsyncIterator
from datetime import date
from uuid import uuid4

import httpx
import psycopg
import pytest
import pytest_asyncio
from cryptography.fernet import Fernet

from email_agent.config import Settings
from email_agent.container import Container, build_container
from email_agent.integration_exceptions import MailAuthFailedError
from email_agent.models.mail import (
    DraftMessage,
    FetchedMail,
    FetchResult,
    MailClient,
    MailPeriod,
    MailSettings,
)
from tests.conftest import TABLES, make_settings, new_client
from tests.helpers import mail

PASSWORD = "app-pass-word-1234"
BODY = {
    "provider": "gmail",
    "host": "imap.gmail.com",
    "port": 993,
    "username": "me@gmail.com",
    "password": PASSWORD,
    "folder": "INBOX",
    "draftsFolder": "[Gmail]/Drafts",
}


class FakeMailClient(MailClient):
    def __init__(self) -> None:
        self.reject = False
        raw = f"Message-ID: <parcel-7@example.com>\n{mail('Parcel', 'Where is my parcel?')}"
        self.inbox = [FetchedMail(7, raw.encode())]
        self.drafts: list[DraftMessage] = []
        self.sent: list[DraftMessage] = []
        self.reject_send = False
        self.periods: list[MailPeriod] = []
        self.used_passwords: list[str] = []

    async def check(self, settings: MailSettings) -> None:
        self.used_passwords.append(settings.password)
        if self.reject:
            raise MailAuthFailedError

    async def fetch_new(
        self,
        settings: MailSettings,
        after_uid: int,
        uid_validity: int | None,
        limit: int,
        period: MailPeriod,
    ) -> FetchResult:
        self.periods.append(period)
        self.used_passwords.append(settings.password)
        if self.reject:
            raise MailAuthFailedError
        return FetchResult(1, [m for m in self.inbox if period.is_set or m.uid > after_uid][:limit])

    async def save_draft(self, settings: MailSettings, draft: DraftMessage) -> None:
        self.drafts.append(draft)

    async def send(self, settings: MailSettings, message: DraftMessage) -> None:
        if self.reject_send:
            raise MailAuthFailedError
        self.sent.append(message)


@pytest_asyncio.fixture
async def fake() -> FakeMailClient:
    return FakeMailClient()


async def _open(settings: Settings, fake: FakeMailClient) -> AsyncIterator[Container]:
    built = build_container(settings, None, fake)
    await built.db.open()
    await built.db.execute(f"TRUNCATE {TABLES} CASCADE")
    await built.kb.load()
    yield built
    await built.crm.close()
    await built.db.close()


@pytest_asyncio.fixture
async def connected(
    schema: None, crm_server: None, fake: FakeMailClient
) -> AsyncIterator[Container]:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(), ALLOW_PRIVATE_MAIL_HOSTS=True
    )
    async for built in _open(settings, fake):
        yield built


@pytest_asyncio.fixture
async def api(connected: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(connected) as client:
        yield client


async def _mailbox(api: httpx.AsyncClient) -> str:
    response = await api.post("/api/mailboxes", json={"name": "Support"})
    assert response.status_code == 201
    return str(response.json()["id"])


async def test_connection_is_saved_without_exposing_the_password(
    api: httpx.AsyncClient, connected: Container
) -> None:
    mailbox_id = await _mailbox(api)
    saved = await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    assert saved.status_code == 200
    assert PASSWORD not in saved.text
    listed = (await api.get("/api/mailboxes")).json()["mailboxes"][0]
    assert listed["connection"]["username"] == "me@gmail.com"
    assert PASSWORD not in str(listed)
    async with await psycopg.AsyncConnection.connect(connected.settings.DATABASE_URL) as db:
        cursor = await db.execute("SELECT password_enc FROM mailbox_connections")
        row = await cursor.fetchone()
    assert row is not None
    assert PASSWORD not in row[0]


async def test_editing_without_a_password_keeps_the_old_one(
    api: httpx.AsyncClient, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    changed = {k: v for k, v in BODY.items() if k != "password"} | {"folder": "Support"}
    assert (
        await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=changed)
    ).status_code == 200
    assert (await api.post(f"/api/mailboxes/{mailbox_id}/connection/test")).status_code == 204
    assert fake.used_passwords == [PASSWORD]


async def test_new_connection_needs_a_password(api: httpx.AsyncClient) -> None:
    mailbox_id = await _mailbox(api)
    body = {k: v for k, v in BODY.items() if k != "password"}
    response = await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=body)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "CONNECTION_NOT_FOUND"


async def test_wrong_password_is_reported_and_remembered(
    api: httpx.AsyncClient, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    fake.reject = True
    response = await api.post(f"/api/mailboxes/{mailbox_id}/sync")
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "MAIL_AUTH_FAILED"
    listed = (await api.get("/api/mailboxes")).json()["mailboxes"][0]
    assert listed["connection"]["lastError"] == "MAIL_AUTH_FAILED"


async def test_sync_imports_new_mail_once(api: httpx.AsyncClient, connected: Container) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    first = await api.post(f"/api/mailboxes/{mailbox_id}/sync")
    assert first.json() == {"fetched": 1, "limitReached": False}
    await connected.worker.drain()
    second = await api.post(f"/api/mailboxes/{mailbox_id}/sync")
    assert second.json()["fetched"] == 0
    emails = (await api.get("/api/emails")).json()["emails"]
    assert len(emails) == 1
    assert emails[0]["mailboxId"] == mailbox_id
    assert emails[0]["source"] == "imap"


async def test_sync_passes_the_chosen_period_to_the_mail_client(
    api: httpx.AsyncClient, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    response = await api.post(
        f"/api/mailboxes/{mailbox_id}/sync", json={"since": "2026-11-01", "until": "2026-11-30"}
    )
    assert response.status_code == 200
    assert fake.periods == [MailPeriod(date(2026, 11, 1), date(2026, 11, 30))]


async def test_sync_without_a_body_uses_no_period(
    api: httpx.AsyncClient, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    assert (await api.post(f"/api/mailboxes/{mailbox_id}/sync")).status_code == 200
    assert fake.periods == [MailPeriod()]


async def test_a_period_that_ends_before_it_starts_is_refused(
    api: httpx.AsyncClient, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    response = await api.post(
        f"/api/mailboxes/{mailbox_id}/sync", json={"since": "2026-12-01", "until": "2026-11-01"}
    )
    assert response.status_code == 400
    assert response.json()["error"]["fields"][0]["path"] == "since"
    assert fake.periods == []


async def test_fetching_the_same_period_twice_does_not_duplicate_emails(
    api: httpx.AsyncClient, connected: Container
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    period = {"since": "2026-11-01", "until": "2026-11-30"}
    first = await api.post(f"/api/mailboxes/{mailbox_id}/sync", json=period)
    second = await api.post(f"/api/mailboxes/{mailbox_id}/sync", json=period)
    assert first.json()["fetched"] == 1
    assert second.json()["fetched"] == 0
    assert len((await api.get("/api/emails")).json()["emails"]) == 1


async def test_approved_reply_is_saved_as_a_draft_in_the_mailbox(
    api: httpx.AsyncClient, connected: Container, fake: FakeMailClient
) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    await api.post(f"/api/mailboxes/{mailbox_id}/sync")
    await connected.worker.drain()
    email_id = (await api.get("/api/emails")).json()["emails"][0]["id"]
    draft = (await api.get(f"/api/emails/{email_id}")).json()["draft"]
    approved = await api.post(f"/api/drafts/{draft['id']}/approve", json={})
    assert approved.status_code == 200
    assert len(fake.drafts) == 1
    assert fake.drafts[0].from_address == "me@gmail.com"
    actions = [
        entry["action"] for entry in (await api.get(f"/api/emails/{email_id}")).json()["audit"]
    ]
    assert "draft_saved_to_mailbox" in actions


async def test_disconnect_forgets_the_login(api: httpx.AsyncClient) -> None:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    assert (await api.delete(f"/api/mailboxes/{mailbox_id}/connection")).status_code == 204
    assert (await api.get("/api/mailboxes")).json()["mailboxes"][0]["connection"] is None
    assert (await api.delete(f"/api/mailboxes/{mailbox_id}/connection")).status_code == 404


async def test_private_hosts_are_refused(
    schema: None, crm_server: None, fake: FakeMailClient
) -> None:
    settings = make_settings(SECRETS_KEY=Fernet.generate_key().decode())
    async for built in _open(settings, fake):
        async with new_client(built) as api:
            mailbox_id = await _mailbox(api)
            response = await api.put(
                f"/api/mailboxes/{mailbox_id}/connection", json=BODY | {"host": "127.0.0.1"}
            )
            assert response.status_code == 400
            assert response.json()["error"]["code"] == "MAIL_HOST_BLOCKED"


async def test_connection_needs_a_server_key(
    schema: None, crm_server: None, fake: FakeMailClient
) -> None:
    async for built in _open(make_settings(ALLOW_PRIVATE_MAIL_HOSTS=True), fake):
        async with new_client(built) as api:
            mailbox_id = str(uuid4())
            response = await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
            assert response.status_code == 503
            assert response.json()["error"]["code"] == "MAIL_NOT_CONFIGURED"


async def test_server_account_connects_without_sending_the_password_to_the_browser(
    schema: None, crm_server: None, fake: FakeMailClient
) -> None:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        ALLOW_PRIVATE_MAIL_HOSTS=True,
        GMAIL_IMAP_USER="demo@gmail.com",
        GMAIL_IMAP_APP_PASSWORD="abcd efgh ijkl mnop",
    )
    async for built in _open(settings, fake):
        async with new_client(built) as client:
            meta = (await client.get("/api/meta")).json()
            assert meta["serverMailboxAvailable"] is True
            assert "demo@gmail.com" not in str(meta)
            mailbox_id = await _mailbox(client)
            saved = await client.put(f"/api/mailboxes/{mailbox_id}/connection/server-account")
            assert saved.status_code == 200
            assert saved.json()["username"] == "demo@gmail.com"
            assert saved.json()["host"] == "imap.gmail.com"
            assert "abcd" not in saved.text
            assert (
                await client.post(f"/api/mailboxes/{mailbox_id}/connection/test")
            ).status_code == 204
            assert fake.used_passwords == ["abcd efgh ijkl mnop"]


async def test_server_account_needs_the_settings(api: httpx.AsyncClient) -> None:
    assert (await api.get("/api/meta")).json()["serverMailboxAvailable"] is False
    mailbox_id = await _mailbox(api)
    response = await api.put(f"/api/mailboxes/{mailbox_id}/connection/server-account")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "SERVER_MAILBOX_NOT_SET"


async def test_listing_connects_the_account_from_the_server_settings(
    schema: None, crm_server: None, fake: FakeMailClient
) -> None:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        GMAIL_IMAP_USER="env@gmail.com",
        GMAIL_IMAP_APP_PASSWORD="abcd efgh ijkl mnop",
        ALLOW_PRIVATE_MAIL_HOSTS=True,
    )
    async for built in _open(settings, fake):
        async with new_client(built) as api:
            first = (await api.get("/api/mailboxes")).json()["mailboxes"]
            second = (await api.get("/api/mailboxes")).json()["mailboxes"]
    assert len(first) == 1
    assert first[0]["connection"]["username"] == "env@gmail.com"
    assert "abcd" not in str(first)
    assert [box["id"] for box in second] == [box["id"] for box in first]


async def test_listing_connects_nothing_without_server_settings(
    schema: None, crm_server: None, fake: FakeMailClient
) -> None:
    settings = make_settings(SECRETS_KEY=Fernet.generate_key().decode())
    async for built in _open(settings, fake):
        async with new_client(built) as api:
            listed = (await api.get("/api/mailboxes")).json()["mailboxes"]
    assert listed == []


async def test_a_blocked_server_host_does_not_break_the_listing(
    schema: None, crm_server: None, fake: FakeMailClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr("email_agent.services.connections_service.is_public_host", lambda _: False)
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        GMAIL_IMAP_USER="env@gmail.com",
        GMAIL_IMAP_APP_PASSWORD="abcd efgh ijkl mnop",
    )
    async for built in _open(settings, fake):
        async with new_client(built) as api:
            response = await api.get("/api/mailboxes")
    assert response.status_code == 200
    assert response.json()["mailboxes"][0]["connection"] is None
