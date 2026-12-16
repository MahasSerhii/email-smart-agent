from datetime import UTC, datetime
from uuid import uuid4

from email_agent.constants.enums import EmailSource
from email_agent.models.domain import EmailRow
from email_agent.services.forward_service import build_forward_body, forward_subject


def _email(body: str = "Hello there") -> EmailRow:
    return EmailRow(
        id=uuid4(),
        owner_id=uuid4(),
        source=EmailSource.PASTE,
        sender="Jana <jana@example.cz>",
        subject="Order",
        body=body,
        language=None,
        category=None,
        urgency=None,
        injection_suspected=False,
        received_at=datetime(2026, 12, 13, 10, 0, tzinfo=UTC),
    )


def test_forward_subject_is_prefixed_once() -> None:
    assert forward_subject("Order") == "Fwd: Order"
    assert forward_subject("Fwd: Order") == "Fwd: Order"
    assert forward_subject("FWD: order") == "FWD: order"


def test_forward_body_quotes_the_message_after_the_note() -> None:
    body = build_forward_body(_email(), "  Please check ")
    assert body.startswith("Please check\n\n---------- Forwarded message")
    assert "From: Jana <jana@example.cz>" in body
    assert body.endswith("Hello there")


def test_forward_body_without_a_note_starts_with_the_quote() -> None:
    assert build_forward_body(_email(), None).startswith("---------- Forwarded message")
    assert build_forward_body(_email(), "   ").startswith("---------- Forwarded message")
