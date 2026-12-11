from collections.abc import AsyncIterator
from dataclasses import dataclass, field

import httpx
import pytest_asyncio
from cryptography.fernet import Fernet

from email_agent.container import Container, build_container
from email_agent.services.api_caller import ApiCaller
from tests.conftest import TABLES, make_settings, new_client
from tests.helpers import mail

SECRET = "token-abc-123"


@dataclass
class Remote:
    requests: list[httpx.Request] = field(default_factory=list)
    status: int = 200
    body: str = '{"orderId":"ORD-1001","status":"shipped","eta":"2026-12-12"}'

    def handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        return httpx.Response(self.status, text=self.body)


@pytest_asyncio.fixture
async def remote() -> Remote:
    return Remote()


async def _container(remote: Remote, **settings: object) -> AsyncIterator[Container]:
    values = {"SECRETS_KEY": Fernet.generate_key().decode(), "ALLOW_PRIVATE_API_HOSTS": True}
    config = make_settings(**{**values, **settings})  # type: ignore[arg-type]
    caller = ApiCaller(config, httpx.MockTransport(remote.handle))
    built = build_container(config, None, None, caller)
    await built.db.open()
    await built.db.execute(f"TRUNCATE {TABLES} CASCADE")
    await built.kb.load()
    yield built
    await built.crm.close()
    await built.db.close()


@pytest_asyncio.fixture
async def api(
    schema: None, crm_server: None, remote: Remote
) -> AsyncIterator[tuple[httpx.AsyncClient, Container]]:
    async for built in _container(remote):
        async with new_client(built) as client:
            yield client, built


FETCH = {
    "name": "Order lookup",
    "kind": "fetch",
    "url": "https://api.example.com/orders?q={subject}",
    "authHeader": "Authorization",
    "authSecret": SECRET,
    "categories": ["order_status"],
}
SEND = {
    "name": "Log to CRM",
    "kind": "send",
    "url": "https://api.example.com/replies",
    "categories": ["order_status"],
}
RAW = mail("Where is my order ORD-1001?", "Hello, I would like to know where my order ORD-1001 is.")


async def test_secret_is_write_only(api: tuple[httpx.AsyncClient, Container]) -> None:
    client, _ = api
    created = await client.post("/api/scenarios", json=FETCH)
    assert created.status_code == 201
    assert SECRET not in created.text
    assert created.json()["hasSecret"] is True
    listed = (await client.get("/api/scenarios")).text
    assert SECRET not in listed
    scenario_id = created.json()["id"]
    kept = await client.put(
        f"/api/scenarios/{scenario_id}", json={k: v for k, v in FETCH.items() if k != "authSecret"}
    )
    assert kept.json()["hasSecret"] is True
    cleared = await client.put(
        f"/api/scenarios/{scenario_id}",
        json={"name": "x", "kind": "fetch", "url": "https://a.example.com"},
    )
    assert cleared.json()["hasSecret"] is False
    assert cleared.json()["authHeader"] is None


async def test_invalid_url_and_secret_without_header(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    bad = await client.post("/api/scenarios", json={**FETCH, "url": "file:///etc/passwd"})
    assert bad.status_code == 400
    assert bad.json()["error"]["code"] == "VALIDATION_FAILED"
    lonely = await client.post("/api/scenarios", json={**FETCH, "authHeader": None})
    assert lonely.status_code == 400


async def test_fetch_result_reaches_the_agent_and_the_timeline(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, container = api
    await client.post("/api/scenarios", json=FETCH)
    response = await client.post("/api/emails", json={"raw": RAW})
    assert response.status_code == 201
    await container.worker.drain()
    email_id = response.json()["emailIds"][0]
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    names = [step["name"] for step in detail["run"]["steps"]]
    assert "API: Order lookup" in names
    step = next(s for s in detail["run"]["steps"] if s["name"] == "API: Order lookup")
    assert step["status"] == "ok"
    assert "shipped" in str(step["output"])
    assert remote.requests[0].headers["authorization"] == SECRET
    assert "q=Where%20is%20my%20order%20ORD-1001%3F" in str(remote.requests[0].url)
    assert SECRET not in str(detail)
    actions = [entry["action"] for entry in detail["audit"]]
    assert "api_call_ok" in actions


async def test_scenario_that_does_not_match_is_skipped(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, container = api
    await client.post("/api/scenarios", json={**FETCH, "keyword": "refund"})
    await client.post("/api/emails", json={"raw": RAW})
    await container.worker.drain()
    assert remote.requests == []


async def test_failing_api_does_not_stop_the_run(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, container = api
    remote.status = 500
    remote.body = "boom"
    await client.post("/api/scenarios", json=FETCH)
    response = await client.post("/api/emails", json={"raw": RAW})
    await container.worker.drain()
    detail = (await client.get(f"/api/emails/{response.json()['emailIds'][0]}")).json()
    assert detail["draft"] is not None
    step = next(s for s in detail["run"]["steps"] if s["name"].startswith("API:"))
    assert step["status"] == "error"
    assert "api_call_failed" in [entry["action"] for entry in detail["audit"]]


async def test_send_scenario_posts_after_approval_only(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, container = api
    await client.post("/api/scenarios", json=SEND)
    response = await client.post("/api/emails", json={"raw": RAW})
    await container.worker.drain()
    email_id = response.json()["emailIds"][0]
    assert remote.requests == []
    draft = (await client.get(f"/api/emails/{email_id}")).json()["draft"]
    approved = await client.post(f"/api/drafts/{draft['id']}/approve", json={"body": "Shipped!"})
    assert approved.status_code == 200
    assert len(remote.requests) == 1
    sent = remote.requests[0]
    assert sent.method == "POST"
    payload = httpx.Response(200, content=sent.content).json()
    assert payload["reply"] == "Shipped!"
    assert payload["category"] == "order_status"
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    assert "api_call_ok" in [entry["action"] for entry in detail["audit"]]
    assert "api.example.com" not in str(detail["audit"])


async def test_rejected_draft_sends_nothing(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, container = api
    await client.post("/api/scenarios", json=SEND)
    response = await client.post("/api/emails", json={"raw": RAW})
    await container.worker.drain()
    draft = (await client.get(f"/api/emails/{response.json()['emailIds'][0]}")).json()["draft"]
    assert (await client.post(f"/api/drafts/{draft['id']}/reject", json={})).status_code == 200
    assert remote.requests == []


async def test_only_fetch_scenarios_can_be_tested(
    api: tuple[httpx.AsyncClient, Container], remote: Remote
) -> None:
    client, _ = api
    fetch_id = (await client.post("/api/scenarios", json=FETCH)).json()["id"]
    send_id = (await client.post("/api/scenarios", json=SEND)).json()["id"]
    tested = await client.post(f"/api/scenarios/{fetch_id}/test")
    assert tested.status_code == 200
    assert tested.json()["ok"] is True
    assert "shipped" in tested.json()["result"]
    refused = await client.post(f"/api/scenarios/{send_id}/test")
    assert refused.status_code == 409
    assert refused.json()["error"]["code"] == "SCENARIO_NOT_TESTABLE"
    assert len(remote.requests) == 1


async def test_delete_and_limit(api: tuple[httpx.AsyncClient, Container]) -> None:
    client, _ = api
    scenario_id = (await client.post("/api/scenarios", json=SEND)).json()["id"]
    assert (await client.delete(f"/api/scenarios/{scenario_id}")).status_code == 204
    assert (await client.delete(f"/api/scenarios/{scenario_id}")).status_code == 404
    for _ in range(10):
        assert (await client.post("/api/scenarios", json=SEND)).status_code == 201
    over = await client.post("/api/scenarios", json=SEND)
    assert over.status_code == 409
    assert over.json()["error"]["code"] == "SCENARIO_LIMIT_REACHED"


async def test_private_addresses_are_blocked_by_default(
    schema: None, crm_server: None, remote: Remote
) -> None:
    async for built in _container(remote, ALLOW_PRIVATE_API_HOSTS=False):
        async with new_client(built) as client:
            local = {**FETCH, "url": "http://169.254.169.254/latest/meta-data"}
            scenario_id = (await client.post("/api/scenarios", json=local)).json()["id"]
            result = await client.post(f"/api/scenarios/{scenario_id}/test")
            assert result.json()["ok"] is False
            assert result.json()["result"] == "API_HOST_BLOCKED"
    assert remote.requests == []
