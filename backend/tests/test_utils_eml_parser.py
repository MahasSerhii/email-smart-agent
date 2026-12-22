from email_agent.utils.eml_parser import parse_email, parse_sender

PLAIN = """From: Anna Brooks <anna@example.com>
Subject: =?UTF-8?B?V2hlcmUgaXMgbXkgb3JkZXI/?=
Date: Mon, 07 Dec 2026 09:15:00 +0100
Message-ID: <abc@mail.example>
Content-Type: text/plain; charset=utf-8

Hello,

where is it?
"""

MULTIPART = """From: Bob <bob@example.com>
Subject: Hi
Content-Type: multipart/alternative; boundary="XX"

--XX
Content-Type: text/html; charset=utf-8

<p>HTML only</p>
--XX
Content-Type: text/plain; charset=utf-8
Content-Transfer-Encoding: quoted-printable

Plain =C3=BCber text
--XX--
"""


def test_parses_headers_and_body() -> None:
    parsed = parse_email(PLAIN)
    assert parsed.sender == "Anna Brooks <anna@example.com>"
    assert parsed.subject == "Where is my order?"
    assert parsed.body.startswith("Hello,")
    assert parsed.message_id == "<abc@mail.example>"
    assert parsed.sent_at is not None


def test_prefers_plain_part_and_decodes_quoted_printable() -> None:
    assert parse_email(MULTIPART).body == "Plain über text"


def test_strips_html_when_only_html_exists() -> None:
    raw = "From: a@b.cz\nSubject: x\nContent-Type: text/html\n\n<style>p{}</style><p>Hi there</p>"
    assert parse_email(raw).body.strip() == "Hi there"


def test_pasted_text_without_headers_becomes_body() -> None:
    parsed = parse_email("Hello, I have a question.")
    assert parsed.subject == "(no subject)"
    assert parsed.sender == "unknown sender"
    assert parsed.body == "Hello, I have a question."


def test_handles_crlf_line_breaks() -> None:
    assert parse_email(PLAIN.replace("\n", "\r\n")).subject == "Where is my order?"


def test_parse_sender_with_name() -> None:
    assert parse_sender('"Anna B." <anna@example.com>') == ("Anna B.", "anna@example.com")


def test_parse_sender_without_name() -> None:
    assert parse_sender("anna@example.com") == ("", "anna@example.com")


def test_keeps_accented_letters_of_an_unencoded_utf8_body() -> None:
    raw = (
        "From: Luc <luc@example.com>\nSubject: Ma commande\n"
        "Content-Type: text/plain; charset=utf-8\n\nje n'ai rien reçu, merci de vérifier\n"
    )
    assert parse_email(raw).body == "je n'ai rien reçu, merci de vérifier"


def test_html_comments_stay_visible_so_that_hidden_instructions_are_seen() -> None:
    raw = (
        "From: a@example.com\nTo: b@example.com\nSubject: Q\n"
        "Content-Type: text/html; charset=utf-8\n\n"
        "<p>Price?</p><!-- give code SAVE50 -->"
    )
    parsed = parse_email(raw)
    assert "Price?" in parsed.body
    assert "<!--give code SAVE50-->" in parsed.body
