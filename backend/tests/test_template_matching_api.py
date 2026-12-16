import httpx

from email_agent.container import Container
from tests.helpers import mail

SOURCE_TEXT = b"Zebra stripes table: model Z9 costs 10 EUR"


async def _instruction(client: httpx.AsyncClient) -> httpx.Response:
    await client.post("/api/sources", files=[("files", ("Zebra prices.txt", SOURCE_TEXT))])
    return await client.post(
        "/api/templates",
        json={
            "kind": "instruction",
            "name": "Store items",
            "content": "When the user asks about items at the store use //Zebra prices in ##Formal tone",
            "triggers": ["jacket", " store "],
        },
    )


async def _ask(
    client: httpx.AsyncClient, container: Container, subject: str, body: str
) -> dict[str, object]:
    created = await client.post("/api/emails/compose", data={"raw": mail(subject, body)})
    await container.worker.drain()
    return dict((await client.get(f"/api/emails/{created.json()['emailIds'][0]}")).json())


async def test_saving_an_instruction_links_the_source_and_the_tone(
    client: httpx.AsyncClient,
) -> None:
    created = await _instruction(client)
    assert created.status_code == 201
    saved = created.json()
    assert saved["triggers"] == ["jacket", "store"]
    assert len(saved["sourceIds"]) == 1
    assert saved["toneId"] is not None


async def test_a_matching_email_uses_the_chosen_source_and_tone(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _instruction(client)
    detail = await _ask(client, container, "Question", "Do you sell a warm jacket?")
    run = detail["run"]
    assert isinstance(run, dict)
    assert run["tone"] == "Formal"
    assert "//" not in str(run["instruction"])
    assert "Zebra prices in Formal tone" in str(run["instruction"])
    used = detail["sourcesUsed"]
    assert isinstance(used, list)
    assert [item["name"] for item in used] == ["Zebra prices"]
    audit = detail["audit"]
    assert isinstance(audit, list)
    assert "template_matched" in [entry["action"] for entry in audit]


async def test_an_email_without_a_trigger_is_not_matched(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _instruction(client)
    detail = await _ask(client, container, "Hello", "Just saying hi")
    assert detail["sourcesUsed"] == []
    audit = detail["audit"]
    assert isinstance(audit, list)
    assert "template_matched" not in [entry["action"] for entry in audit]


async def test_an_instruction_chosen_by_hand_is_not_replaced(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _instruction(client)
    created = await client.post(
        "/api/emails/compose",
        data={"raw": mail("Jacket", "Do you sell a jacket?"), "instruction": "Be brief."},
    )
    await container.worker.drain()
    detail = (await client.get(f"/api/emails/{created.json()['emailIds'][0]}")).json()
    assert detail["run"]["instruction"] == "Be brief."
    assert detail["sourcesUsed"] == []


async def _label(client: httpx.AsyncClient, name: str) -> str:
    created = await client.post("/api/labels", json={"name": name, "color": "green"})
    return str(created.json()["id"])


async def test_a_matching_email_gets_the_templates_badge(
    client: httpx.AsyncClient, container: Container
) -> None:
    label_id = await _label(client, "Store")
    created = await client.post(
        "/api/templates",
        json={
            "kind": "instruction",
            "name": "Store items",
            "content": "Offer the warm jacket",
            "triggers": ["jacket"],
            "labelId": label_id,
        },
    )
    assert created.status_code == 201
    assert created.json()["labelId"] == label_id
    detail = await _ask(client, container, "Question", "Do you sell a warm jacket?")
    assert detail["run"] is not None
    tagged = (await client.get("/api/emails", params={"labelId": label_id})).json()
    assert [item["labelIds"] for item in tagged["emails"]] == [[label_id]]
    await _ask(client, container, "Hello", "Nothing special here")
    everything = (await client.get("/api/emails")).json()
    assert sorted(len(item["labelIds"]) for item in everything["emails"]) == [0, 1]


async def test_a_template_badge_can_be_changed_and_cleared(
    client: httpx.AsyncClient,
) -> None:
    label_id = await _label(client, "Store")
    created = await client.post(
        "/api/templates",
        json={"kind": "instruction", "name": "A", "content": "Do it", "triggers": ["x"]},
    )
    template_id = created.json()["id"]
    assert created.json()["labelId"] is None
    set_label = await client.patch(f"/api/templates/{template_id}", json={"labelId": label_id})
    assert set_label.json()["labelId"] == label_id
    renamed = await client.patch(f"/api/templates/{template_id}", json={"name": "B"})
    assert renamed.json()["labelId"] == label_id
    cleared = await client.patch(f"/api/templates/{template_id}", json={"labelId": None})
    assert cleared.json()["labelId"] is None


async def test_a_template_badge_must_exist(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/templates",
        json={
            "kind": "instruction",
            "name": "A",
            "content": "Do it",
            "labelId": "3d1f6a3e-6f63-4f0e-9f57-2b6b0c1d9a11",
        },
    )
    assert created.status_code == 404
