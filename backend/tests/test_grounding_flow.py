from uuid import UUID

import httpx

from email_agent.constants.enums import AuditAction, RunStatus, StepType
from email_agent.constants.grounding import CHECK_STEP_NAME
from email_agent.container import Container
from tests.helpers import draft_of, mail, submit_and_run

NO_DATA_MAIL = mail("Hello there", "Just wanted to say hi and ask something vague.")
ORDER_MAIL = mail("Order ORD-1001", "Where is my order ORD-1001?")


async def test_defaults_are_on(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/reply-rules")
    assert response.json() == {"requireData": True, "holdingReply": True}


async def test_rules_can_be_changed(client: httpx.AsyncClient) -> None:
    saved = await client.put("/api/reply-rules", json={"requireData": False, "holdingReply": True})
    assert saved.json() == {"requireData": False, "holdingReply": True}
    assert (await client.get("/api/reply-rules")).json() == saved.json()


async def test_no_data_gives_a_holding_reply_instead_of_an_invented_one(
    container: Container, owner: UUID
) -> None:
    email_id = await submit_and_run(container, owner, NO_DATA_MAIL)
    detail = await container.emails.detail(owner, email_id)
    assert detail.run is not None
    assert detail.run.status is RunStatus.COMPLETED
    assert "we will reply by email" in (await draft_of(container, owner, email_id)).body
    checks = [step for step in detail.steps if step.name == CHECK_STEP_NAME]
    assert [step.type for step in checks] == [StepType.TOOL]


async def test_without_the_holding_reply_the_email_waits_for_a_person(
    container: Container, owner: UUID
) -> None:
    await container.reply_rules.update(require_data=True, holding_reply=False)
    email_id = await submit_and_run(container, owner, NO_DATA_MAIL)
    detail = await container.emails.detail(owner, email_id)
    assert detail.run is not None
    assert detail.run.status is RunStatus.ESCALATED
    assert detail.draft is None
    assert any(row.action is AuditAction.ESCALATED for row in detail.audit)


async def test_with_the_rule_off_the_model_reply_is_kept(container: Container, owner: UUID) -> None:
    await container.reply_rules.update(require_data=False, holding_reply=True)
    email_id = await submit_and_run(container, owner, NO_DATA_MAIL)
    assert "we will reply by email" not in (await draft_of(container, owner, email_id)).body


async def test_an_order_record_counts_as_data(container: Container, owner: UUID) -> None:
    email_id = await submit_and_run(container, owner, ORDER_MAIL)
    body = (await draft_of(container, owner, email_id)).body
    assert "we will reply by email" not in body
    assert "PB123456789" in body
