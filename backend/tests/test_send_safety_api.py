from collections.abc import AsyncIterator

import httpx
import pytest_asyncio
from cryptography.fernet import Fernet

from email_agent.container import Container
from tests.conftest import make_settings, new_client
from tests.test_connections_api import FakeMailClient, _open
from tests.test_sending_api import _approve, _detail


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
async def api(sending: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(sending) as client:
        yield client


@pytest_asyncio.fixture
async def limited(schema: None, crm_server: None, fake: FakeMailClient) -> AsyncIterator[Container]:
    settings = make_settings(
        SECRETS_KEY=Fernet.generate_key().decode(),
        ALLOW_PRIVATE_MAIL_HOSTS=True,
        MAIL_SENDING_ENABLED=True,
        MAIL_SEND_DELAY_SECONDS=0,
        MAIL_DAILY_LIMIT=1,
    )
    async for built in _open(settings, fake):
        yield built


@pytest_asyncio.fixture
async def limited_api(limited: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(limited) as client:
        yield client


async def _forward(api: httpx.AsyncClient, email_id: str, to: str) -> None:
    response = await api.post(f"/api/emails/{email_id}/forward", json={"toAddress": to})
    assert response.status_code in (200, 201)


async def _outbox(api: httpx.AsyncClient, email_id: str) -> dict[str, str]:
    outbox: dict[str, str] = (await _detail(api, email_id)).json()["outbox"]
    return outbox


async def test_a_provider_failure_is_stored_with_a_reason(
    api: httpx.AsyncClient, sending: Container, fake: FakeMailClient
) -> None:
    fake.reject_send = True
    email_id, _ = await _approve(api, sending)
    await sending.sender.dispatch_due()
    outbox = await _outbox(api, email_id)
    assert outbox["status"] == "failed"
    assert outbox["failureReason"] == "provider"


async def test_the_agent_never_sends_to_its_own_mailbox(
    api: httpx.AsyncClient, sending: Container, fake: FakeMailClient
) -> None:
    email_id, _ = await _approve(api, sending)
    await sending.sender.dispatch_due()
    fake.sent.clear()
    await _forward(api, email_id, "Me@Gmail.com")
    await sending.sender.dispatch_due()
    assert fake.sent == []


async def test_the_daily_limit_stops_further_sends_with_a_reason(
    limited_api: httpx.AsyncClient, limited: Container, fake: FakeMailClient
) -> None:
    email_id, _ = await _approve(limited_api, limited)
    await limited.sender.dispatch_due()
    assert len(fake.sent) == 1
    await _forward(limited_api, email_id, "boss@example.com")
    await limited.sender.dispatch_due()
    assert len(fake.sent) == 1
    items = (await limited_api.get("/api/outbox")).json()["items"]
    blocked = next(item for item in items if item["toAddress"] == "boss@example.com")
    assert blocked["status"] == "failed"
    assert blocked["failureReason"] == "daily_limit"


async def test_a_reply_draft_reports_how_it_was_written(
    api: httpx.AsyncClient, sending: Container
) -> None:
    email_id, _ = await _approve(api, sending)
    detail = (await _detail(api, email_id)).json()
    assert detail["replySource"] in {"model", "model_with_data", "fallback", "template"}


async def test_settings_cannot_be_read_or_changed_without_a_session(
    sending: Container,
) -> None:
    app_client = new_client(sending)
    app_client.headers.pop("x-session-id")
    async with app_client as anonymous:
        for method, path in (
            ("GET", "/api/agent-policy"),
            ("PUT", "/api/agent-policy"),
            ("PUT", "/api/auto-reply"),
            ("PUT", "/api/reply-rules"),
            ("PUT", "/api/models"),
            ("GET", "/api/usage"),
        ):
            response = await anonymous.request(method, path, json={})
            assert response.status_code == 401, path
        assert (await anonymous.get("/api/health")).status_code == 200
        assert (await anonymous.get("/api/meta")).status_code == 401
