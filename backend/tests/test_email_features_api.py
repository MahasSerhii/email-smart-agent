import httpx

from email_agent.container import Container
from tests.helpers import mail


async def _send(
    client: httpx.AsyncClient, container: Container, subject: str, body: str, **extra: str
) -> str:
    response = await client.post("/api/emails", json={"raw": mail(subject, body), **extra})
    assert response.status_code == 201
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def _listing(client: httpx.AsyncClient, **params: str) -> list[dict[str, object]]:
    response = await client.get("/api/emails", params=params)
    assert response.status_code == 200
    return list(response.json()["emails"])


async def test_labels_can_be_created_assigned_filtered_and_deleted(
    client: httpx.AsyncClient, container: Container
) -> None:
    first = await _send(client, container, "Order ORD-1001", "Where is ORD-1001?")
    await _send(client, container, "Hello", "Just saying hi")
    label = (await client.post("/api/labels", json={"name": "VIP", "color": "red"})).json()
    renamed = await client.patch(f"/api/labels/{label['id']}", json={"name": "Very VIP"})
    assert renamed.json()["name"] == "Very VIP"
    assert renamed.json()["color"] == "red"
    patched = await client.patch(f"/api/emails/{first}", json={"labelIds": [label["id"]]})
    assert patched.status_code == 204
    tagged = await _listing(client, labelId=label["id"])
    assert [item["id"] for item in tagged] == [first]
    assert tagged[0]["labelIds"] == [label["id"]]
    assert (await client.delete(f"/api/labels/{label['id']}")).status_code == 204
    assert (await _listing(client))[0]["labelIds"] == []


async def test_unknown_label_cannot_be_assigned(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Hello", "hi")
    response = await client.patch(
        f"/api/emails/{email_id}", json={"labelIds": ["00000000-0000-4000-8000-000000000000"]}
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "LABEL_NOT_FOUND"


async def test_star_trash_restore_and_empty_trash(
    client: httpx.AsyncClient, container: Container
) -> None:
    keep = await _send(client, container, "Keep", "keep me")
    drop = await _send(client, container, "Drop", "drop me")
    await client.patch(f"/api/emails/{keep}", json={"starred": True})
    assert [item["id"] for item in await _listing(client, view="important")] == [keep]
    assert (await client.post(f"/api/emails/{drop}/trash")).status_code == 204
    assert [item["id"] for item in await _listing(client)] == [keep]
    trashed = await _listing(client, view="trash")
    assert [item["id"] for item in trashed] == [drop]
    assert trashed[0]["trashedAt"] is not None
    assert (await client.post(f"/api/emails/{drop}/restore")).status_code == 204
    assert len(await _listing(client)) == 2
    await client.post(f"/api/emails/{drop}/trash")
    assert (await client.post("/api/emails/empty-trash")).status_code == 204
    assert await _listing(client, view="trash") == []
    assert [item["id"] for item in await _listing(client)] == [keep]


async def test_sorting_and_search(client: httpx.AsyncClient, container: Container) -> None:
    await _send(client, container, "Banana order", "Where is my order ORD-1001?")
    await _send(client, container, "Apple", "This is urgent, the heater is broken asap")
    by_subject = await _listing(client, sort="subject", order="asc")
    assert [item["subject"] for item in by_subject] == ["Apple", "Banana order"]
    by_subject_desc = await _listing(client, sort="subject", order="desc")
    assert by_subject_desc[0]["subject"] == "Banana order"
    assert len(await _listing(client, sort="urgency")) == 2
    found = await _listing(client, q="banana")
    assert [item["subject"] for item in found] == ["Banana order"]
    assert await _listing(client, q="100%_") == []


async def test_mailboxes_filter_hide_and_delete(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await client.post("/api/mailboxes", json={"name": "Support"})
    assert created.status_code == 201
    mailbox = created.json()
    email_id = await _send(
        client, container, "Order ORD-1001", "Where is it?", mailboxId=mailbox["id"]
    )
    await _send(client, container, "Other", "no mailbox")
    assert [item["id"] for item in await _listing(client, mailboxId=mailbox["id"])] == [email_id]
    hidden = await client.patch(f"/api/mailboxes/{mailbox['id']}", json={"enabled": False})
    assert hidden.json()["enabled"] is False
    assert (await client.delete(f"/api/mailboxes/{mailbox['id']}")).status_code == 204
    assert (await _listing(client))[1]["mailboxId"] is None


async def _template_id(client: httpx.AsyncClient, kind: str, name: str | None = None) -> str:
    items = (await client.get("/api/templates", params={"kind": kind})).json()["templates"]
    return str(next(item["id"] for item in items if name is None or item["name"] == name))


async def test_default_tone_is_used_unless_the_reply_picks_another(
    client: httpx.AsyncClient, container: Container
) -> None:
    formal = await _template_id(client, "tone", "Formal")
    marked = await client.put(f"/api/templates/{formal}/default")
    assert marked.status_code == 200
    assert marked.json()["isDefault"] is True
    first = await _send(client, container, "Hello", "hi")
    assert (await client.get(f"/api/emails/{first}")).json()["run"]["tone"] == "Formal"
    concise = await _template_id(client, "tone", "Concise")
    second = await _send(client, container, "Hello again", "hi", toneId=concise)
    assert (await client.get(f"/api/emails/{second}")).json()["run"]["tone"] == "Concise"


async def test_only_one_default_per_kind_and_it_can_be_cleared(client: httpx.AsyncClient) -> None:
    formal = await _template_id(client, "tone", "Formal")
    concise = await _template_id(client, "tone", "Concise")
    await client.put(f"/api/templates/{formal}/default")
    await client.put(f"/api/templates/{concise}/default")
    tones = (await client.get("/api/templates", params={"kind": "tone"})).json()["templates"]
    assert [item["name"] for item in tones if item["isDefault"]] == ["Concise"]
    assert (await client.delete(f"/api/templates/{concise}/default")).status_code == 204
    tones = (await client.get("/api/templates", params={"kind": "tone"})).json()["templates"]
    assert not any(item["isDefault"] for item in tones)


async def test_a_hidden_template_cannot_become_the_default(client: httpx.AsyncClient) -> None:
    formal = await _template_id(client, "tone", "Formal")
    await client.patch(f"/api/templates/{formal}", json={"enabled": False})
    response = await client.put(f"/api/templates/{formal}/default")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "TEMPLATE_DISABLED"


async def test_default_instruction_is_used(client: httpx.AsyncClient, container: Container) -> None:
    offer = await _template_id(client, "instruction")
    await client.put(f"/api/templates/{offer}/default")
    content = next(
        item["content"]
        for item in (await client.get("/api/templates", params={"kind": "instruction"})).json()[
            "templates"
        ]
        if item["id"] == offer
    )
    email_id = await _send(client, container, "Hello", "hi")
    assert (await client.get(f"/api/emails/{email_id}")).json()["run"]["instruction"] == content


async def test_overview_counts(client: httpx.AsyncClient, container: Container) -> None:
    first = await _send(client, container, "Order ORD-1001", "Where is my order ORD-1001?")
    second = await _send(client, container, "Lawsuit", "I will sue you, my lawyer is involved")
    third = await _send(client, container, "Hi", "hello")
    await client.post(f"/api/emails/{third}/trash")
    await client.patch(f"/api/emails/{first}", json={"starred": True})
    overview = (await client.get("/api/overview")).json()
    assert overview["total"] == 2
    assert overview["trashed"] == 1
    assert overview["starred"] == 1
    assert overview["awaitingReview"] + overview["escalated"] == 2
    assert overview["escalated"] == 1
    assert sum(item["count"] for item in overview["byCategory"]) == 2
    assert overview["byMailbox"][0]["total"] == 2
    assert second


async def test_comments_can_be_added_edited_and_deleted(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Hello", "hi")
    created = await client.post(f"/api/emails/{email_id}/comments", json={"body": "Call back"})
    assert created.status_code == 201
    comment = created.json()
    edited = await client.patch(f"/api/comments/{comment['id']}", json={"body": "Call tomorrow"})
    assert edited.json()["body"] == "Call tomorrow"
    assert edited.json()["updatedAt"] is not None
    listing = (await client.get(f"/api/emails/{email_id}/comments")).json()["comments"]
    assert [item["body"] for item in listing] == ["Call tomorrow"]
    assert (await _listing(client))[0]["commentCount"] == 1
    assert (await client.delete(f"/api/comments/{comment['id']}")).status_code == 204
    missing = await client.delete(f"/api/comments/{comment['id']}")
    assert missing.json()["error"]["code"] == "COMMENT_NOT_FOUND"


async def test_translation_is_cached(client: httpx.AsyncClient, container: Container) -> None:
    email_id = await _send(client, container, "Hello", "Where is my parcel?")
    first = await client.post(f"/api/emails/{email_id}/translate", json={"language": "cs"})
    assert first.status_code == 200
    assert "Czech" in first.json()["body"]
    calls = (await client.get("/api/usage")).json()["month"]["calls"]
    second = await client.post(f"/api/emails/{email_id}/translate", json={"language": "cs"})
    assert second.json() == first.json()
    assert (await client.get("/api/usage")).json()["month"]["calls"] == calls


async def test_spam_leaves_the_inbox_but_stays_in_all_and_the_spam_folder(
    client: httpx.AsyncClient, container: Container
) -> None:
    keep = await _send(client, container, "Order ORD-1001", "Where is it?")
    junk = await _send(client, container, "Win a prize", "click here")
    assert (await client.patch(f"/api/emails/{junk}", json={"spam": True})).status_code == 204
    assert [item["id"] for item in await _listing(client, view="inbox")] == [keep]
    assert {item["id"] for item in await _listing(client, view="all")} == {keep, junk}
    assert [item["id"] for item in await _listing(client, view="spam")] == [junk]
    overview = (await client.get("/api/overview")).json()
    assert overview["total"] == 1
    assert overview["spam"] == 1
    await client.patch(f"/api/emails/{junk}", json={"spam": False})
    assert await _listing(client, view="spam") == []
    assert len(await _listing(client, view="inbox")) == 2


async def test_important_hides_spam_and_trashed_emails(
    client: httpx.AsyncClient, container: Container
) -> None:
    first = await _send(client, container, "Order ORD-1001", "Where is it?")
    second = await _send(client, container, "Hello", "hi")
    for email_id in (first, second):
        await client.patch(f"/api/emails/{email_id}", json={"starred": True})
    await client.patch(f"/api/emails/{second}", json={"spam": True})
    assert [item["id"] for item in await _listing(client, view="important")] == [first]
    await client.post(f"/api/emails/{first}/trash")
    assert await _listing(client, view="important") == []
    assert [item["id"] for item in await _listing(client, view="spam")] == [second]
