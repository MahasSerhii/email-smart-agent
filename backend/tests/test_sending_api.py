from collections.abc import AsyncIterator

import httpx
import pytest_asyncio
from cryptography.fernet import Fernet

from email_agent.container import Container
from tests.conftest import make_settings, new_client
from tests.test_connections_api import BODY, FakeMailClient, _mailbox, _open


@pytest_asyncio.fixture
async def fake() -> FakeMailClient:
    return FakeMailClient()


@pytest_asyncio.fixture
async def sending(schema: None, crm_server: None, fake: FakeMailClient) -> AsyncIterator[Container]:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        ALLOW_PRIVATE_MAIL_HOSTS=True,
        MAIL_SENDING_ENABLED=True,
        MAIL_SEND_DELAY_SECONDS=0,
    )
    async for built in _open(settings, fake):
        yield built


@pytest_asyncio.fixture
async def waiting(schema: None, crm_server: None, fake: FakeMailClient) -> AsyncIterator[Container]:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        ALLOW_PRIVATE_MAIL_HOSTS=True,
        MAIL_SENDING_ENABLED=True,
        MAIL_SEND_DELAY_SECONDS=60,
    )
    async for built in _open(settings, fake):
        yield built


@pytest_asyncio.fixture
async def api(sending: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(sending) as client:
        yield client


@pytest_asyncio.fixture
async def slow_api(waiting: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(waiting) as client:
        yield client


async def _approve(api: httpx.AsyncClient, container: Container) -> tuple[str, httpx.Response]:
    mailbox_id = await _mailbox(api)
    await api.put(f"/api/mailboxes/{mailbox_id}/connection", json=BODY)
    await api.post(f"/api/mailboxes/{mailbox_id}/sync")
    await container.worker.drain()
    email_id = (await api.get("/api/emails")).json()["emails"][0]["id"]
    draft = (await api.get(f"/api/emails/{email_id}")).json()["draft"]
    return email_id, await api.post(f"/api/drafts/{draft['id']}/approve", json={})


async def _detail(api: httpx.AsyncClient, email_id: str) -> httpx.Response:
    return await api.get(f"/api/emails/{email_id}")


async def _outbox_status(api: httpx.AsyncClient, email_id: str) -> str:
    return str((await _detail(api, email_id)).json()["outbox"]["status"])


async def _actions(api: httpx.AsyncClient, email_id: str) -> list[str]:
    audit = (await _detail(api, email_id)).json()["audit"]
    return [str(entry["action"]) for entry in audit]


async def test_an_approved_reply_waits_then_is_really_sent(
    api: httpx.AsyncClient, sending: Container, fake: FakeMailClient
) -> None:
    email_id, approved = await _approve(api, sending)
    assert approved.status_code == 200
    queued = approved.json()["outbox"]
    assert queued["status"] == "queued"
    assert queued["origin"] == "manual"
    assert fake.sent == []
    assert await sending.sender.dispatch_due() == 1
    assert await _outbox_status(api, email_id) == "sent"
    assert fake.sent[0].from_address == "me@gmail.com"
    assert "mail_sent" in await _actions(api, email_id)
    assert await sending.sender.dispatch_due() == 0


async def test_a_failed_send_stays_in_the_outbox_and_is_logged(
    api: httpx.AsyncClient, sending: Container, fake: FakeMailClient
) -> None:
    fake.reject_send = True
    email_id, _ = await _approve(api, sending)
    await sending.sender.dispatch_due()
    assert await _outbox_status(api, email_id) == "failed"
    assert fake.sent == []
    assert "mail_send_failed" in await _actions(api, email_id)


async def test_nothing_is_sent_before_the_delay_ends(
    slow_api: httpx.AsyncClient, waiting: Container, fake: FakeMailClient
) -> None:
    email_id, approved = await _approve(slow_api, waiting)
    assert approved.json()["outbox"]["status"] == "queued"
    assert await waiting.sender.dispatch_due() == 0
    assert fake.sent == []
    assert await _outbox_status(slow_api, email_id) == "queued"


async def test_stopping_a_queued_reply_sends_nothing_and_reopens_the_draft(
    slow_api: httpx.AsyncClient, waiting: Container, fake: FakeMailClient
) -> None:
    email_id, approved = await _approve(slow_api, waiting)
    outbox_id = approved.json()["outbox"]["id"]
    stopped = await slow_api.post(f"/api/outbox/{outbox_id}/cancel")
    assert stopped.status_code == 200
    assert stopped.json()["status"] == "cancelled"
    assert (await _detail(slow_api, email_id)).json()["draft"]["status"] == "pending"
    assert "mail_cancelled" in await _actions(slow_api, email_id)
    assert await waiting.sender.dispatch_due() == 0
    assert fake.sent == []


async def test_a_sent_message_cannot_be_stopped(api: httpx.AsyncClient, sending: Container) -> None:
    _, approved = await _approve(api, sending)
    await sending.sender.dispatch_due()
    late = await api.post(f"/api/outbox/{approved.json()['outbox']['id']}/cancel")
    assert late.status_code == 409
    assert late.json()["error"]["code"] == "OUTBOX_NOT_CANCELLABLE"


async def test_stopping_an_unknown_message_is_not_found(api: httpx.AsyncClient) -> None:
    missing = await api.post("/api/outbox/0f8fad5b-d9cb-469f-a165-70867728950e/cancel")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "OUTBOX_NOT_FOUND"


async def test_a_forward_is_queued_and_sent_too(
    api: httpx.AsyncClient, sending: Container, fake: FakeMailClient
) -> None:
    email_id, _ = await _approve(api, sending)
    await sending.sender.dispatch_due()
    forwarded = await api.post(
        f"/api/emails/{email_id}/forward", json={"toAddress": "boss@example.com"}
    )
    assert forwarded.status_code == 201
    assert forwarded.json()["status"] == "queued"
    await sending.sender.dispatch_due()
    assert fake.sent[-1].to_address == "boss@example.com"
