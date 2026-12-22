from uuid import uuid4

import httpx

from email_agent.container import Container
from tests.helpers import mail

ORDER = mail("Where is order ORD-1001?", "Where is my order ORD-1001?")


async def _create(client: httpx.AsyncClient, container: Container, raw: str = ORDER) -> str:
    response = await client.post("/api/emails", json={"raw": raw})
    assert response.status_code == 201
    await container.worker.drain()
    return str(response.json()["emailIds"][0])


async def test_full_review_flow(client: httpx.AsyncClient, container: Container) -> None:
    email_id = await _create(client, container)
    listing = (await client.get("/api/emails")).json()["emails"]
    assert listing[0]["runStatus"] == "completed"
    assert listing[0]["draftStatus"] == "pending"
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    assert detail["email"]["category"] == "order_status"
    assert detail["run"]["tone"] == "Friendly"
    assert [step["name"] for step in detail["run"]["steps"]][:2] == ["classify", "act"]
    draft_id = detail["draft"]["id"]
    approved = await client.post(f"/api/drafts/{draft_id}/approve", json={"body": "Edited reply"})
    assert approved.status_code == 200
    assert approved.json()["draft"]["status"] == "edited"
    outbox = (await client.get("/api/outbox")).json()["items"]
    assert outbox[0]["body"] == "Edited reply"
    again = await client.post(f"/api/drafts/{draft_id}/reject", json={})
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "DRAFT_ALREADY_REVIEWED"


async def test_missing_session_header_is_rejected(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/emails", headers={"x-session-id": ""})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "SESSION_REQUIRED"


async def test_validation_errors_use_the_common_body(client: httpx.AsyncClient) -> None:
    response = await client.post("/api/emails", json={"raw": "", "toneId": "rude"})
    body = response.json()["error"]
    assert response.status_code == 400
    assert body["code"] == "VALIDATION_FAILED"
    assert {field["path"] for field in body["fields"]} == {"raw", "toneId"}
    assert body["requestId"]


async def test_non_eml_upload_is_rejected(client: httpx.AsyncClient) -> None:
    response = await client.post("/api/emails/upload", files={"file": ("a.txt", b"hello")})
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"


async def test_eml_upload_creates_an_email(client: httpx.AsyncClient, container: Container) -> None:
    tones = (await client.get("/api/templates", params={"kind": "tone"})).json()["templates"]
    concise = next(item["id"] for item in tones if item["name"] == "Concise")
    files = {"file": ("order.eml", ORDER.encode(), "message/rfc822")}
    response = await client.post("/api/emails/upload", files=files, data={"toneId": concise})
    assert response.status_code == 201
    await container.worker.drain()
    email_id = response.json()["emailIds"][0]
    assert (await client.get(f"/api/emails/{email_id}")).json()["run"]["tone"] == "Concise"


async def test_unknown_email_returns_404(client: httpx.AsyncClient) -> None:
    response = await client.get(f"/api/emails/{uuid4()}")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "EMAIL_NOT_FOUND"


async def test_rerun_and_delete(client: httpx.AsyncClient, container: Container) -> None:
    email_id = await _create(client, container)
    assert (await client.post(f"/api/emails/{email_id}/rerun", json={})).status_code == 202
    conflict = await client.post(f"/api/emails/{email_id}/rerun", json={})
    assert conflict.status_code == 409
    await container.worker.drain()
    assert (await client.delete(f"/api/emails/{email_id}")).status_code == 204
    assert (await client.get("/api/emails")).json()["emails"] == []


async def test_demo_loads_emails(client: httpx.AsyncClient, container: Container) -> None:
    response = await client.post("/api/emails/demo")
    assert len(response.json()["emailIds"]) == 12
    await container.worker.drain()


async def test_meta_usage_and_health(client: httpx.AsyncClient, container: Container) -> None:
    meta = (await client.get("/api/meta")).json()
    assert meta["sendingEnabled"] is False
    assert meta["maxMailboxes"] == 10
    await _create(client, container)
    usage = (await client.get("/api/usage")).json()
    assert usage["month"]["calls"] == 3
    assert (await client.get("/api/health")).json() == {"status": "ok", "database": True}


async def test_transcription_rejects_non_audio(client: httpx.AsyncClient) -> None:
    response = await client.post(
        "/api/voice/transcribe", files={"audio": ("a.txt", b"x", "text/plain")}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "AUDIO_INVALID"


async def test_timestamps_are_utc_with_a_z_suffix(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _create(client, container)
    listing = (await client.get("/api/emails")).json()["emails"]
    assert listing[0]["receivedAt"].endswith("Z")
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    approved = await client.post(f"/api/drafts/{detail['draft']['id']}/approve", json={})
    assert approved.json()["draft"]["reviewedAt"].endswith("Z")
    outbox = (await client.get("/api/outbox")).json()["items"]
    assert outbox[0]["createdAt"].endswith("Z")


async def test_an_edit_is_saved_without_approving(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _create(client, container)
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    draft_id = detail["draft"]["id"]
    original = detail["draft"]["originalBody"]
    saved = await client.put(f"/api/drafts/{draft_id}/body", json={"body": "Half-written edit"})
    assert saved.status_code == 200
    assert saved.json()["body"] == "Half-written edit"
    assert saved.json()["status"] == "pending"
    again = (await client.get(f"/api/emails/{email_id}")).json()["draft"]
    assert again["body"] == "Half-written edit"
    assert again["originalBody"] == original
    approved = await client.post(f"/api/drafts/{draft_id}/approve", json={"body": None})
    assert approved.json()["draft"]["status"] == "edited"
    outbox = (await client.get("/api/outbox")).json()["items"]
    assert outbox[0]["body"] == "Half-written edit"


async def test_a_reviewed_draft_can_no_longer_be_edited(
    client: httpx.AsyncClient, container: Container
) -> None:
    email_id = await _create(client, container)
    draft_id = (await client.get(f"/api/emails/{email_id}")).json()["draft"]["id"]
    await client.post(f"/api/drafts/{draft_id}/reject", json={})
    late = await client.put(f"/api/drafts/{draft_id}/body", json={"body": "Too late"})
    assert late.status_code == 409
