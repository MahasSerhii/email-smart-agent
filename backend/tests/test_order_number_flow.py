from datetime import UTC, datetime, timedelta
from email.utils import format_datetime
from uuid import UUID

from email_agent.constants.enums import AuditAction
from email_agent.constants.reply_source import ReplySource
from email_agent.container import Container
from email_agent.utils.reply_source import reply_source
from tests.helpers import draft_of, mail, submit_and_run


async def test_an_order_question_without_a_number_asks_for_it(
    container: Container, owner: UUID
) -> None:
    await container.auto_reply.set_enabled(True)
    email_id = await submit_and_run(container, owner, mail("Order", "Hello, where is my order?"))
    detail = await container.emails.detail(owner, email_id)
    assert "order number" in (await draft_of(container, owner, email_id)).body
    assert reply_source(detail.steps) is ReplySource.TEMPLATE
    assert detail.outbox is not None


async def test_an_order_question_with_a_number_is_not_asked_again(
    container: Container, owner: UUID
) -> None:
    email_id = await submit_and_run(container, owner, mail("Order", "Where is order ORD-1001?"))
    detail = await container.emails.detail(owner, email_id)
    assert reply_source(detail.steps) is not ReplySource.TEMPLATE


async def test_a_reply_to_an_old_email_waits_for_review(container: Container, owner: UUID) -> None:
    await container.auto_reply.set_enabled(True)
    sent = format_datetime(datetime.now(UTC) - timedelta(days=4))
    raw = (
        f"From: Anna <anna@example.com>\nSubject: Order\nDate: {sent}\n\nWhere is order ORD-1001?\n"
    )
    email_id = await submit_and_run(container, owner, raw)
    detail = await container.emails.detail(owner, email_id)
    assert detail.outbox is None
    actions = [item.action for item in (await container.activity.page(owner, 0, 50)).items]
    assert AuditAction.AUTO_REPLY_SKIPPED in actions
