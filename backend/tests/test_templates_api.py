import asyncio
from uuid import uuid4

import httpx

from email_agent.container import Container
from tests.conftest import new_client
from tests.helpers import mail

ORDER = mail("Where is order ORD-1001?", "Where is my order ORD-1001?")


async def _templates(client: httpx.AsyncClient, kind: str) -> list[dict[str, object]]:
    response = await client.get("/api/templates", params={"kind": kind})
    return list(response.json()["templates"])


async def test_first_visit_gets_starter_templates(client: httpx.AsyncClient) -> None:
    tones = await _templates(client, "tone")
    instructions = await _templates(client, "instruction")
    assert [item["name"] for item in tones] == ["Friendly", "Formal", "Concise"]
    assert len(instructions) == 2
    assert len(await _templates(client, "tone")) == 3


async def test_create_edit_hide_and_delete_a_template(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/templates", json={"kind": "tone", "name": "Warm", "content": "very warm"}
    )
    assert created.status_code == 201
    template_id = created.json()["id"]
    edited = await client.patch(f"/api/templates/{template_id}", json={"content": "warmer"})
    assert edited.json()["content"] == "warmer"
    hidden = await client.patch(f"/api/templates/{template_id}", json={"enabled": False})
    assert hidden.json()["enabled"] is False
    assert (await client.delete(f"/api/templates/{template_id}")).status_code == 204
    missing = await client.patch(f"/api/templates/{template_id}", json={"name": "x"})
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "TEMPLATE_NOT_FOUND"


async def test_tone_guide_is_limited_to_200_characters(client: httpx.AsyncClient) -> None:
    response = await client.post(
        "/api/templates", json={"kind": "tone", "name": "Long", "content": "x" * 201}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_FAILED"


async def test_template_limit_per_kind(client: httpx.AsyncClient) -> None:
    for index in range(17):
        response = await client.post(
            "/api/templates", json={"kind": "tone", "name": f"T{index}", "content": "ok"}
        )
        assert response.status_code == 201
    response = await client.post(
        "/api/templates", json={"kind": "tone", "name": "Over", "content": "ok"}
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "TEMPLATE_LIMIT_REACHED"


async def test_run_uses_the_chosen_tone_and_rejects_hidden_ones(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await client.post(
        "/api/templates", json={"kind": "tone", "name": "Pirate", "content": "talk like a pirate"}
    )
    tone_id = created.json()["id"]
    sent = await client.post("/api/emails", json={"raw": ORDER, "toneId": tone_id})
    await container.worker.drain()
    email_id = sent.json()["emailIds"][0]
    run = (await client.get(f"/api/emails/{email_id}")).json()["run"]
    assert run["tone"] == "Pirate"
    await client.patch(f"/api/templates/{tone_id}", json={"enabled": False})
    hidden = await client.post("/api/emails", json={"raw": ORDER, "toneId": tone_id})
    assert hidden.status_code == 409
    assert hidden.json()["error"]["code"] == "TEMPLATE_DISABLED"
    unknown = await client.post("/api/emails", json={"raw": ORDER, "toneId": str(uuid4())})
    assert unknown.json()["error"]["code"] == "TEMPLATE_NOT_FOUND"


async def test_templates_are_private_to_a_visitor(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await client.post(
        "/api/templates", json={"kind": "tone", "name": "Mine", "content": "mine"}
    )
    async with new_client(container) as other:
        response = await other.delete(f"/api/templates/{created.json()['id']}")
    assert response.status_code == 404


async def test_parallel_first_requests_all_see_the_starter_templates(
    client: httpx.AsyncClient,
) -> None:
    responses = await asyncio.gather(*(client.get("/api/templates") for _ in range(6)))
    counts = {len(response.json()["templates"]) for response in responses}
    assert counts == {5}


async def test_reply_text_is_stored_and_only_counts_when_enabled(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/templates",
        json={
            "kind": "instruction",
            "name": "Shipping",
            "content": "Be brief",
            "triggers": ["shipping"],
            "replyText": " We ship in 2 days ",
            "replyTextEnabled": True,
        },
    )
    body = created.json()
    assert body["replyText"] == "We ship in 2 days"
    assert body["replyTextEnabled"] is True
    switched = await client.patch(f"/api/templates/{body['id']}", json={"replyTextEnabled": False})
    assert switched.json()["replyText"] == "We ship in 2 days"
    assert switched.json()["replyTextEnabled"] is False
    emptied = await client.patch(
        f"/api/templates/{body['id']}", json={"replyText": "", "replyTextEnabled": True}
    )
    assert emptied.json()["replyTextEnabled"] is False
