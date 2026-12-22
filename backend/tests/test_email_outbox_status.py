import httpx

from email_agent.container import Container
from tests.helpers import mail

ORDER_MAIL = mail("Where is my order ORD-1001?", "Hello, where is my order ORD-1001?")


async def test_the_list_and_the_detail_show_whether_the_reply_left(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await client.post("/api/emails", json={"raw": ORDER_MAIL})
    email_id = created.json()["emailIds"][0]
    await container.worker.drain()
    assert (await client.get("/api/emails")).json()["emails"][0]["outboxStatus"] is None
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    await client.post(f"/api/drafts/{detail['draft']['id']}/approve", json={"body": None})
    listed = (await client.get("/api/emails")).json()["emails"][0]
    assert listed["outboxStatus"] == "saved"
    after = (await client.get(f"/api/emails/{email_id}")).json()
    assert after["email"]["outboxStatus"] == "saved"
