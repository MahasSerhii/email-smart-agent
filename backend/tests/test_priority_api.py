import httpx

from email_agent.container import Container
from tests.helpers import mail


async def _send(client: httpx.AsyncClient, container: Container, subject: str, body: str) -> str:
    response = await client.post("/api/emails", json={"raw": mail(subject, body)})
    assert response.status_code == 201
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def test_defaults_are_created_on_first_use(client: httpx.AsyncClient) -> None:
    body = (await client.get("/api/priority")).json()
    assert {rule["kind"] for rule in body["rules"]} == {
        "new_email",
        "keywords",
        "first_from_sender_today",
        "repeat_from_sender_today",
        "has_attachment",
    }
    assert [level["name"] for level in body["levels"]] == [
        "Low",
        "Normal",
        "Medium",
        "High",
        "Critical",
    ]
    again = (await client.get("/api/priority")).json()
    assert len(again["rules"]) == len(body["rules"])


async def test_rules_can_be_added_changed_and_removed(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/priority/rules",
        json={"kind": "keywords", "name": "Legal", "score": 50, "keywords": [" lawyer ", "lawyer"]},
    )
    assert created.status_code == 201
    rule = created.json()
    assert rule["keywords"] == ["lawyer"]
    changed = await client.patch(
        f"/api/priority/rules/{rule['id']}", json={"score": 15, "enabled": False}
    )
    assert changed.json()["score"] == 15
    assert changed.json()["enabled"] is False
    assert (await client.delete(f"/api/priority/rules/{rule['id']}")).status_code == 204
    missing = await client.patch(f"/api/priority/rules/{rule['id']}", json={"score": 1})
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "PRIORITY_RULE_NOT_FOUND"


async def test_levels_can_be_added_recolored_and_removed(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/priority/levels", json={"name": "Emergency", "color": "pink", "minScore": 90}
    )
    assert created.status_code == 201
    level = created.json()
    changed = await client.patch(
        f"/api/priority/levels/{level['id']}", json={"name": "Drop everything", "color": "violet"}
    )
    assert changed.json()["name"] == "Drop everything"
    assert changed.json()["color"] == "violet"
    assert changed.json()["minScore"] == 90
    assert (await client.delete(f"/api/priority/levels/{level['id']}")).status_code == 204
    missing = await client.delete(f"/api/priority/levels/{level['id']}")
    assert missing.json()["error"]["code"] == "PRIORITY_LEVEL_NOT_FOUND"


async def test_invalid_scores_and_empty_names_are_rejected(client: httpx.AsyncClient) -> None:
    too_high = await client.post(
        "/api/priority/rules", json={"kind": "new_email", "name": "x", "score": 1000}
    )
    assert too_high.status_code == 400
    empty = await client.post(
        "/api/priority/levels", json={"name": "", "color": "red", "minScore": 10}
    )
    assert empty.status_code == 400


async def test_an_email_detail_shows_its_score_level_and_reasons(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Refund", "This is urgent, I want a refund")
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    priority = detail["priority"]
    names = [reason["name"] for reason in priority["reasons"]]
    assert "Urgent words" in names
    assert "New email" in names
    assert priority["score"] == sum(reason["score"] for reason in priority["reasons"])
    assert priority["level"]["name"] in {"Low", "Medium", "High", "Critical"}


async def test_a_second_email_from_the_same_sender_today_scores_as_a_repeat(
    client: httpx.AsyncClient, container: Container
) -> None:
    first = await _send(client, container, "One", "hello")
    second = await _send(client, container, "Two", "hello again")
    first_names = [
        r["name"] for r in (await client.get(f"/api/emails/{first}")).json()["priority"]["reasons"]
    ]
    second_names = [
        r["name"] for r in (await client.get(f"/api/emails/{second}")).json()["priority"]["reasons"]
    ]
    assert "First email from this sender today" in first_names
    assert "Another email from this sender today" in second_names
