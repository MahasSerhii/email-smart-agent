import httpx

from email_agent.container import Container
from email_agent.repositories.outbox_attachments import OutboxAttachmentsRepository
from tests.helpers import mail


async def _email(client: httpx.AsyncClient, container: Container) -> str:
    response = await client.post("/api/emails", json={"raw": mail("Order", "Where is it?")})
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def test_a_written_reply_is_saved_with_its_files(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _email(client, container)
    response = await client.post(
        f"/api/emails/{email_id}/reply",
        data={"toAddress": "buyer@example.com", "subject": "Re: Order", "body": "It ships today."},
        files=[("files", ("invoice.txt", b"total 10", "text/plain"))],
    )
    assert response.status_code == 201
    item = response.json()
    assert item["body"] == "It ships today."
    assert item["subject"] == "Re: Order"
    stored = await OutboxAttachmentsRepository(container.db).list_for(item["id"])
    assert [(file.filename, file.data) for file in stored] == [("invoice.txt", b"total 10")]


async def test_a_reply_needs_text_and_an_address(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _email(client, container)
    empty = await client.post(
        f"/api/emails/{email_id}/reply",
        data={"toAddress": "buyer@example.com", "subject": "Re: Order", "body": ""},
    )
    assert empty.status_code == 400
    wrong = await client.post(
        f"/api/emails/{email_id}/reply",
        data={"toAddress": "nobody", "subject": "Re: Order", "body": "Hi"},
    )
    assert wrong.status_code == 400


async def test_a_reply_accepts_at_most_five_files(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _email(client, container)
    files = [("files", (f"f{i}.txt", b"x", "text/plain")) for i in range(6)]
    response = await client.post(
        f"/api/emails/{email_id}/reply",
        data={"toAddress": "buyer@example.com", "subject": "Re: Order", "body": "Hi"},
        files=files,
    )
    assert response.status_code == 409
