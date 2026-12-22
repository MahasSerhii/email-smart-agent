import re
from datetime import datetime
from email import policy
from email.message import EmailMessage
from email.parser import BytesParser
from email.utils import parsedate_to_datetime

from email_agent.constants.limits import FALLBACK_FROM, FALLBACK_SUBJECT
from email_agent.models.domain import ParsedEmail
from email_agent.utils.thread_key import referenced_ids, thread_key

HEADER_LINE = re.compile(r"^[A-Za-z][A-Za-z0-9-]*:")
CONTINUATION = re.compile(r"^[ \t]")
TAGS = re.compile(r"<[^>]+>")
STYLE_BLOCKS = re.compile(r"<(style|script)[\s\S]*?</\1>", re.IGNORECASE)
HTML_COMMENT = re.compile(r"<!--([\s\S]*?)-->")
MULTIPLE_BLANKS = re.compile(r"\n{3,}")
INLINE_SPACES = re.compile(r"[ \t]+")
BLANK_LINE = "\n\n"
REQUIRED_HEADERS = ("from", "subject")
BODY_PREFERENCE = ("plain", "html")
ADDRESS_IN_BRACKETS = re.compile(r"^(.*?)<([^>]+)>\s*$")
OUTER_QUOTES = re.compile(r"^[\"']|[\"']$")


def _looks_like_headers(text: str) -> bool:
    head = text.split(BLANK_LINE, 1)[0]
    lines = head.split("\n")
    if not all(HEADER_LINE.match(line) or CONTINUATION.match(line) for line in lines):
        return False
    names = [line.split(":", 1)[0].lower() for line in lines if HEADER_LINE.match(line)]
    return any(name in names for name in REQUIRED_HEADERS)


def _strip_html(html: str) -> str:
    hidden = [f"<!--{item.strip()}-->" for item in HTML_COMMENT.findall(html) if item.strip()]
    without_blocks = STYLE_BLOCKS.sub("", HTML_COMMENT.sub("", html))
    visible = INLINE_SPACES.sub(" ", TAGS.sub(" ", without_blocks))
    return "\n".join([visible, *hidden]) if hidden else visible


def _body_of(message: EmailMessage) -> str:
    part = message.get_body(preferencelist=BODY_PREFERENCE)
    if part is None:
        return ""
    content = part.get_content()
    text = content if isinstance(content, str) else ""
    return _strip_html(text) if part.get_content_subtype() == "html" else text


def _sent_at(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return parsedate_to_datetime(value)
    except (TypeError, ValueError):
        return None


def _header(message: EmailMessage, name: str) -> str:
    return " ".join(str(message.get(name, "")).split())


def _plain(text: str) -> ParsedEmail:
    return ParsedEmail(
        sender=FALLBACK_FROM, subject=FALLBACK_SUBJECT, body=text, message_id=None, sent_at=None
    )


def parse_email(raw: str) -> ParsedEmail:
    text = raw.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not _looks_like_headers(text):
        return _plain(text)
    parsed = BytesParser(_class=EmailMessage, policy=policy.default).parsebytes(
        text.encode("utf-8")
    )
    body = MULTIPLE_BLANKS.sub(BLANK_LINE, _body_of(parsed)).strip()
    return ParsedEmail(
        sender=_header(parsed, "from") or FALLBACK_FROM,
        subject=_header(parsed, "subject") or FALLBACK_SUBJECT,
        body=body,
        message_id=_header(parsed, "message-id") or None,
        sent_at=_sent_at(_header(parsed, "date")),
        references=referenced_ids(_header(parsed, "in-reply-to"), _header(parsed, "references")),
        thread_key=thread_key(
            _header(parsed, "message-id"),
            _header(parsed, "in-reply-to"),
            _header(parsed, "references"),
        ),
    )


def parse_sender(sender: str) -> tuple[str, str]:
    match = ADDRESS_IN_BRACKETS.match(sender)
    if not match:
        return "", sender.strip()
    return OUTER_QUOTES.sub("", match.group(1).strip()), match.group(2).strip()
