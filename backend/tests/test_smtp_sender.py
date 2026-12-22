from email_agent.models.mail import DraftMessage, MailAttachment
from email_agent.providers.smtp_sender import build_message, smtp_host


def test_the_smtp_host_follows_the_imap_host() -> None:
    assert smtp_host("imap.gmail.com") == "smtp.gmail.com"
    assert smtp_host("IMAP.example.com") == "smtp.example.com"
    assert smtp_host("mail.example.com") == "mail.example.com"


def test_the_message_has_the_addresses_subject_and_body() -> None:
    message = build_message(DraftMessage("a@example.com", "me@gmail.com", "Re: Hi", "Thanks", None))
    assert message["To"] == "a@example.com"
    assert message["From"] == "me@gmail.com"
    assert message["Subject"] == "Re: Hi"
    assert message["In-Reply-To"] is None
    assert message.get_content().strip() == "Thanks"


def test_a_reply_points_to_the_original_message() -> None:
    message = build_message(DraftMessage("a@example.com", "me@gmail.com", "Re: Hi", "x", "<id@x>"))
    assert message["In-Reply-To"] == "<id@x>"
    assert message["References"] == "<id@x>"


def test_the_whole_chain_goes_into_references() -> None:
    draft = DraftMessage("a@example.com", "me@gmail.com", "Re: Hi", "x", "<id@x>", ("<root@x>",))
    assert build_message(draft)["References"] == "<root@x> <id@x>"


def test_attached_files_are_added_to_the_message() -> None:
    file = MailAttachment("price.csv", "text/csv", b"a,b\n1,2\n")
    message = build_message(
        DraftMessage("a@example.com", "me@gmail.com", "Re", "See file", None, (), (file,))
    )
    attachments = list(message.iter_attachments())
    assert [part.get_filename() for part in attachments] == ["price.csv"]
    assert attachments[0].get_content_type() == "text/csv"
    assert attachments[0].get_content() == "a,b\n1,2\n"
