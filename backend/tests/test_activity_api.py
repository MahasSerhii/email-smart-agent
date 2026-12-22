import httpx

from email_agent.container import Container
from tests.helpers import mail


async def _send(
    client: httpx.AsyncClient, container: Container, subject: str, body: str = "Hello there"
) -> str:
    response = await client.post("/api/emails", json={"raw": mail(subject, body)})
    assert response.status_code == 201
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def test_each_event_is_one_row_linked_to_its_email(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "First")
    body = (await client.get("/api/activity")).json()
    actions = [item["action"] for item in body["items"]]
    assert "email_received" in actions
    assert "draft_created" in actions
    assert len(actions) == len(set(actions))
    assert {item["emailId"] for item in body["items"]} == {email_id}
    assert body["total"] == len(body["items"])


async def test_an_automatic_reply_is_one_row_not_an_approval_too(
    client: httpx.AsyncClient, container: Container
) -> None:
    await container.auto_reply.set_enabled(True)
    await _send(client, container, "Auto", "Where is my order ORD-1001?")
    actions = [item["action"] for item in (await client.get("/api/activity")).json()["items"]]
    assert "auto_reply_queued" in actions
    assert "draft_approved" not in actions


async def test_activity_is_paged(client: httpx.AsyncClient, container: Container) -> None:
    await _send(client, container, "One")
    await _send(client, container, "Two")
    first = (await client.get("/api/activity", params={"page": 0, "pageSize": 2})).json()
    second = (await client.get("/api/activity", params={"page": 1, "pageSize": 2})).json()
    assert len(first["items"]) == 2
    assert first["total"] == 4
    assert len(second["items"]) == 2
    assert {item["id"] for item in first["items"]}.isdisjoint(
        item["id"] for item in second["items"]
    )
