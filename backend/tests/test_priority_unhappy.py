from uuid import UUID

from email_agent.constants.enums import EmailSource
from email_agent.container import Container
from tests.helpers import DEFAULT_OPTIONS, mail


async def test_an_angry_complaint_gets_a_high_priority(container: Container, owner: UUID) -> None:
    raw = mail("Damaged jacket", "My jacket arrived damaged. This is unacceptable.")
    email_id = await container.emails.submit(owner, raw, EmailSource.DEMO, DEFAULT_OPTIONS)
    detail = await container.emails.detail(owner, email_id)
    result = await container.priority.evaluate(owner, detail.email)
    assert "Unhappy customer words" in [reason.name for reason in result.reasons]
    assert result.level is not None
    assert result.level.name in {"High", "Critical"}


async def test_a_routine_call_request_is_not_high_priority(
    container: Container, owner: UUID
) -> None:
    raw = mail("Call about ORD-2002", "Could someone call me about my order ORD-2002?")
    email_id = await container.emails.submit(owner, raw, EmailSource.DEMO, DEFAULT_OPTIONS)
    detail = await container.emails.detail(owner, email_id)
    result = await container.priority.evaluate(owner, detail.email)
    assert result.score < 40
    assert "Payment problem words" not in [reason.name for reason in result.reasons]


async def test_a_double_charge_still_counts_as_a_payment_problem(
    container: Container, owner: UUID
) -> None:
    raw = mail("Charged twice", "I was charged twice for my order.")
    email_id = await container.emails.submit(owner, raw, EmailSource.DEMO, DEFAULT_OPTIONS)
    detail = await container.emails.detail(owner, email_id)
    result = await container.priority.evaluate(owner, detail.email)
    assert "Payment problem words" in [reason.name for reason in result.reasons]
