from datetime import UTC, datetime
from uuid import uuid4

from email_agent.constants.enums import AttachmentKind, EmailSource
from email_agent.models.domain import AttachmentRow, EmailRow
from email_agent.utils.email_masker import mask_email

NOW = datetime(2026, 12, 10, tzinfo=UTC)
EMAIL = EmailRow(
    id=uuid4(),
    owner_id=uuid4(),
    source=EmailSource.PASTE,
    sender="Anna <anna@example.cz>",
    subject="Order",
    body="Call +420 777 123 456",
    language=None,
    category=None,
    urgency=None,
    injection_suspected=False,
    received_at=NOW,
)
FILE = AttachmentRow(
    id=uuid4(),
    email_id=EMAIL.id,
    filename="a.txt",
    content_type="text/plain",
    kind=AttachmentKind.TEXT,
    size_bytes=10,
    extracted_text="Mail me at bob@example.com",
    created_at=NOW,
)


def test_contact_details_are_masked_in_the_email_and_the_files() -> None:
    masked, count = mask_email(EMAIL, [FILE], enabled=True)
    assert count >= 3
    assert "777" not in masked.body
    assert "bob@example.com" not in masked.attachments[0].text
    assert masked.attachments[0].filename == "a.txt"


def test_nothing_changes_when_masking_is_off() -> None:
    masked, count = mask_email(EMAIL, [FILE], enabled=False)
    assert count == 0
    assert masked.body == EMAIL.body
    assert masked.attachments[0].text == FILE.extracted_text
