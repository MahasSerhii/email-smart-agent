from uuid import UUID

import httpx

from email_agent.container import Container
from tests.helpers import submit_and_run


def _raw(message_id: str, subject: str, body: str, references: str = "") -> str:
    extra = (
        f"In-Reply-To: {references.rsplit(maxsplit=1)[-1]}\nReferences: {references}\n"
        if references
        else ""
    )
    return f"From: Anna <anna@example.com>\nSubject: {subject}\nMessage-ID: {message_id}\n{extra}\n{body}\n"


async def test_a_follow_up_joins_the_thread_and_hides_the_older_message(
    container: Container, owner: UUID
) -> None:
    first = await submit_and_run(container, owner, _raw("<a@x>", "Order", "Where is ORD-1001?"))
    second = await submit_and_run(
        container,
        owner,
        _raw("<c@x>", "Re: Order", "And the invoice?", "<a@x> <b@x>"),
    )
    overview = await container.overview.get(owner, None)
    assert overview.total == 1
    assert first != second


async def test_the_list_shows_one_row_per_thread(
    client: httpx.AsyncClient, container: Container
) -> None:
    await client.post("/api/emails", json={"raw": _raw("<a@x>", "Order", "Where is ORD-1001?")})
    await client.post(
        "/api/emails",
        json={"raw": _raw("<c@x>", "Re: Order", "And the invoice?", "<a@x> <b@x>")},
    )
    await container.worker.drain()
    items = (await client.get("/api/emails")).json()["emails"]
    assert [item["subject"] for item in items] == ["Re: Order"]


async def test_an_old_russian_quote_does_not_change_the_language(
    client: httpx.AsyncClient, container: Container
) -> None:
    body = (
        "Where is my order ORD-1001?\n\n"
        "чт, 17 дек. 2026 г. в 10:00, Care <care@example.com>:\n> Здравствуйте, ваш заказ в пути."
    )
    created = await client.post("/api/emails", json={"raw": _raw("<z@x>", "Order", body)})
    await container.worker.drain()
    email_id = created.json()["emailIds"][0]
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    assert detail["email"]["language"] == "en"


async def test_two_threads_with_the_same_subject_stay_apart(
    client: httpx.AsyncClient, container: Container
) -> None:
    await client.post("/api/emails", json={"raw": _raw("<a@x>", "Order", "First question")})
    await client.post("/api/emails", json={"raw": _raw("<b@x>", "Order", "Second question")})
    await client.post(
        "/api/emails",
        json={"raw": _raw("<c@x>", "Re: Order", "More on the first", "<a@x>")},
    )
    await container.worker.drain()
    emails = (await client.get("/api/emails")).json()["emails"]
    assert sorted(item["subject"] for item in emails) == ["Order", "Re: Order"]


async def test_a_reply_to_our_sent_answer_joins_that_thread(
    client: httpx.AsyncClient, container: Container
) -> None:
    first = await client.post("/api/emails", json={"raw": _raw("<a@x>", "Order", "Where is it?")})
    await client.post("/api/emails", json={"raw": _raw("<b@x>", "Order", "Other thing")})
    await container.worker.drain()
    first_id = first.json()["emailIds"][0]
    reply = "Hello,\n\nThank you for your message. We need to check this before we can answer."
    await container.db.execute(
        "INSERT INTO outbox (draft_id, email_id, owner_id, to_address, subject, body, sent_at)"
        " SELECT d.id, e.id, e.owner_id, 'anna@example.com', 'Re: Order', %s, now()"
        " FROM emails e, drafts d WHERE e.id = %s LIMIT 1",
        (reply, first_id),
    )
    quoted = "More please\n\n> Hello,\n>\n> Thank you for your message. We need to check this\n> before we can answer."
    await client.post(
        "/api/emails",
        json={"raw": _raw("<d@x>", "Re: Order", quoted, "<unknown@mx.google.com>")},
    )
    await container.worker.drain()
    emails = (await client.get("/api/emails")).json()["emails"]
    assert sorted(item["subject"] for item in emails) == ["Order", "Re: Order"]
