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
    for sort in ("urgency", "category", "sender", "status", "label", "starred", "attachments"):
        assert len(await _listing(client, sort=sort, order="desc")) == 2
    await client.patch(f"/api/emails/{by_subject[1]['id']}", json={"starred": True})
    starred_first = await _listing(client, sort="starred", order="desc")
    assert starred_first[0]["subject"] == "Banana order"
    await client.patch(f"/api/emails/{by_subject[0]['id']}", json={"status": "rejected"})
    by_status = await _listing(client, sort="status", order="asc")
    assert by_status[-1]["subject"] == "Apple"
    found = await _listing(client, q="banana")
    assert [item["subject"] for item in found] == ["Banana order"]
    assert await _listing(client, q="100%_") == []


async def test_advanced_filters_narrow_the_list(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _send(client, container, "Banana order", "Where is my order ORD-1001 today?")
    await _send(client, container, "Apple", "The heater is broken asap")
    assert [i["subject"] for i in await _listing(client, subject="banana")] == ["Banana order"]
    assert [i["subject"] for i in await _listing(client, has="heater broken")] == ["Apple"]
    assert [i["subject"] for i in await _listing(client, without="heater")] == ["Banana order"]
    assert len(await _listing(client, **{"from": "example"})) == 2
    assert await _listing(client, **{"from": "nobody-here"}) == []
    assert await _listing(client, hasAttachment="true") == []
    assert len(await _listing(client, minSize="1", maxSize="100000")) == 2
    assert await _listing(client, minSize="100000") == []
    assert len(await _listing(client, dateFrom="2000-01-01", dateTo="2999-12-31")) == 2
    assert await _listing(client, dateTo="2000-01-01") == []
    assert await _listing(client, dateFrom="2999-01-01") == []
    assert (await client.get("/api/emails", params={"dateFrom": "x"})).status_code == 400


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


async def test_overview_counts_the_outbox(client: httpx.AsyncClient, container: Container) -> None:
    assert (await client.get("/api/overview")).json()["outbox"] == 0
    email_id = await _send(client, container, "Order ORD-1001", "Where is it?")
    draft_id = (await client.get(f"/api/emails/{email_id}")).json()["draft"]["id"]
    approved = await client.post(f"/api/drafts/{draft_id}/approve", json={})
    assert approved.status_code == 200
    assert (await client.get("/api/overview")).json()["outbox"] == 1


async def test_status_filter_matches_the_overview_counts(
    client: httpx.AsyncClient, container: Container
) -> None:
    waiting = await _send(client, container, "Order ORD-1001", "Where is my order ORD-1001?")
    approved = await _send(client, container, "Order ORD-1002", "Where is my order ORD-1002?")
    escalated = await _send(client, container, "Lawsuit", "I will sue you, my lawyer is involved")
    draft_id = (await client.get(f"/api/emails/{approved}")).json()["draft"]["id"]
    await client.post(f"/api/drafts/{draft_id}/approve", json={})
    overview = (await client.get("/api/overview")).json()

    def ids(items: list[dict[str, object]]) -> set[object]:
        return {item["id"] for item in items}

    assert ids(await _listing(client, status="approved")) == {approved}
    assert ids(await _listing(client, status="awaiting_review")) == {waiting}
    assert ids(await _listing(client, status="escalated")) == {escalated}
    assert len(await _listing(client, status="approved")) == overview["approved"]
    assert len(await _listing(client, status="awaiting_review")) == overview["awaitingReview"]
    assert len(await _listing(client, status="escalated")) == overview["escalated"]
    assert await _listing(client, status="failed") == []


async def test_unknown_status_is_rejected(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/emails", params={"status": "nope"})
    assert response.status_code == 400


async def test_overview_counts_emails_per_label(
    client: httpx.AsyncClient, container: Container
) -> None:
    label = (await client.post("/api/labels", json={"name": "VIP", "color": "blue"})).json()
    first = await _send(client, container, "Order ORD-1001", "Where is it?")
    second = await _send(client, container, "Hello", "hi")
    for email_id in (first, second):
        await client.patch(f"/api/emails/{email_id}", json={"labelIds": [label["id"]]})
    counts = (await client.get("/api/overview")).json()["byLabel"]
    assert counts == [{"labelId": label["id"], "total": 2}]
    await client.post(f"/api/emails/{second}/trash")
    assert (await client.get("/api/overview")).json()["byLabel"][0]["total"] == 1


async def test_thread_status_defaults_to_open_and_can_change(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Order ORD-1001", "Where is it?")
    assert (await _listing(client))[0]["threadStatus"] == "open"
    patched = await client.patch(f"/api/emails/{email_id}", json={"threadStatus": "pending"})
    assert patched.status_code == 204
    assert (await client.get(f"/api/emails/{email_id}")).json()["email"]["threadStatus"] == (
        "pending"
    )
    assert (
        await client.patch(f"/api/emails/{email_id}", json={"threadStatus": "x"})
    ).status_code == 400
    await client.patch(f"/api/emails/{email_id}", json={"threadStatus": "closed"})
    assert (await _listing(client))[0]["threadStatus"] == "closed"


async def test_status_can_be_set_by_hand_and_drives_filters_and_counts(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Order ORD-1001", "Where is it?")
    patched = await client.patch(f"/api/emails/{email_id}", json={"status": "escalated"})
    assert patched.status_code == 204
    assert (await client.get(f"/api/emails/{email_id}")).json()["email"]["status"] == "escalated"
    assert (await _listing(client, status="escalated"))[0]["id"] == email_id
    assert await _listing(client, status="awaiting_review") == []
    assert (await client.get("/api/overview")).json()["escalated"] == 1
    assert (await client.patch(f"/api/emails/{email_id}", json={"status": "x"})).status_code == 400


async def test_forwarding_saves_a_quoted_message_to_the_outbox(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Order ORD-1001", "Where is it?")
    response = await client.post(
        f"/api/emails/{email_id}/forward",
        json={"toAddress": "boss@example.com", "note": "Please check"},
    )
    assert response.status_code == 201
    item = response.json()
    assert item["toAddress"] == "boss@example.com"
    assert item["subject"] == "Fwd: Order ORD-1001"
    assert item["body"].startswith("Please check")
    assert "Forwarded message" in item["body"]
    assert "Where is it?" in item["body"]
    assert (await client.get("/api/overview")).json()["outbox"] == 1
    again = await client.post(
        f"/api/emails/{email_id}/forward", json={"toAddress": "x@example.com"}
    )
    assert again.status_code == 201


async def test_forwarding_rejects_a_bad_address_and_an_unknown_email(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _send(client, container, "Order ORD-1001", "Where is it?")
    bad = await client.post(f"/api/emails/{email_id}/forward", json={"toAddress": "not-an-address"})
    assert bad.status_code == 400
    missing = await client.post(
        "/api/emails/00000000-0000-0000-0000-000000000000/forward",
        json={"toAddress": "a@example.com"},
    )
    assert missing.status_code == 404


async def test_reset_removes_your_data_and_brings_the_defaults_back(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _send(client, container, "Order ORD-1001", "Where is it?")
    await client.post("/api/labels", json={"name": "VIP", "color": "red"})
    assert len(await _listing(client)) == 1
    await container.db.execute(
        "INSERT INTO llm_usage (kind, model, tokens_in, tokens_out, cost_usd, latency_ms)"
        " VALUES ('chat', 'm', 1, 1, 0, 1)"
    )
    assert (await client.post("/api/reset")).status_code == 204
    left = await container.db.execute("DELETE FROM llm_usage")
    assert left == 0
    assert await _listing(client) == []
    assert (await client.get("/api/labels")).json()["labels"] == []
    tones = (await client.get("/api/templates", params={"kind": "tone"})).json()["templates"]
    assert tones
    assert (await client.get("/api/priority")).status_code == 200
