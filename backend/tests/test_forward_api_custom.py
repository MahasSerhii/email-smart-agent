import httpx

from email_agent.container import Container
from tests.helpers import mail


async def _email(client: httpx.AsyncClient, container: Container) -> str:
    response = await client.post("/api/emails", json={"raw": mail("Order", "Where is it?")})
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def test_forwarding_keeps_the_subject_and_body_the_user_edited(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _email(client, container)
    response = await client.post(
        f"/api/emails/{email_id}/forward",
        json={"toAddress": "boss@example.com", "subject": "Fwd: Look", "body": "My own text"},
    )
    assert response.status_code == 201
    item = response.json()
    assert item["subject"] == "Fwd: Look"
    assert item["body"] == "My own text"


async def test_forwarding_rejects_an_empty_subject(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _email(client, container)
    response = await client.post(
        f"/api/emails/{email_id}/forward", json={"toAddress": "boss@example.com", "subject": ""}
    )
    assert response.status_code == 400
