import smtplib
import ssl
from email.message import EmailMessage

from email_agent.constants.limits import MAIL_TIMEOUT_SECONDS, SMTP_SSL_PORT
from email_agent.integration_exceptions import MailAuthFailedError, MailConnectionFailedError
from email_agent.models.mail import DraftMessage, MailSettings

IMAP_PREFIX = "imap."
SMTP_PREFIX = "smtp."


def smtp_host(imap_host: str) -> str:
    if imap_host.lower().startswith(IMAP_PREFIX):
        return SMTP_PREFIX + imap_host[len(IMAP_PREFIX) :]
    return imap_host


def build_message(message: DraftMessage) -> EmailMessage:
    built = EmailMessage()
    built["To"] = message.to_address
    built["From"] = message.from_address
    built["Subject"] = message.subject
    if message.in_reply_to:
        built["In-Reply-To"] = message.in_reply_to
        built["References"] = " ".join([*message.references, message.in_reply_to])
    built.set_content(message.body)
    for item in message.attachments:
        maintype, _, subtype = item.content_type.partition("/")
        built.add_attachment(
            item.data,
            maintype=maintype or "application",
            subtype=subtype or "octet-stream",
            filename=item.filename,
        )
    return built


def send_message(settings: MailSettings, message: DraftMessage) -> None:
    context = ssl.create_default_context()
    try:
        with smtplib.SMTP_SSL(
            smtp_host(settings.host), SMTP_SSL_PORT, context=context, timeout=MAIL_TIMEOUT_SECONDS
        ) as server:
            server.login(settings.username, settings.password)
            server.send_message(build_message(message))
    except smtplib.SMTPAuthenticationError as error:
        raise MailAuthFailedError from error
    except (smtplib.SMTPException, OSError) as error:
        raise MailConnectionFailedError(type(error).__name__) from error
