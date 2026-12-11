from email_agent.constants.enums import ErrorCode
from email_agent.exceptions import (
    HTTP_BAD_GATEWAY,
    HTTP_BAD_REQUEST,
    HTTP_CONFLICT,
    HTTP_NOT_FOUND,
    HTTP_UNAVAILABLE,
    AppException,
)


class MailNotConfiguredError(AppException):
    def __init__(self) -> None:
        super().__init__(
            ErrorCode.MAIL_NOT_CONFIGURED,
            "Mailbox connections need SECRETS_KEY in the server settings",
            HTTP_UNAVAILABLE,
        )


class MailConnectionFailedError(AppException):
    def __init__(self, reason: str) -> None:
        super().__init__(
            ErrorCode.MAIL_CONNECTION_FAILED,
            f"Could not reach the mail server: {reason}",
            HTTP_BAD_GATEWAY,
        )


class MailAuthFailedError(AppException):
    def __init__(self) -> None:
        super().__init__(
            ErrorCode.MAIL_AUTH_FAILED,
            "The mail server rejected the email or password",
            HTTP_BAD_GATEWAY,
        )


class MailHostBlockedError(AppException):
    def __init__(self, host: str) -> None:
        super().__init__(
            ErrorCode.MAIL_HOST_BLOCKED, f"Host {host} is not allowed", HTTP_BAD_REQUEST
        )


class ServerMailboxNotSetError(AppException):
    def __init__(self) -> None:
        super().__init__(
            ErrorCode.SERVER_MAILBOX_NOT_SET,
            "GMAIL_IMAP_USER and GMAIL_IMAP_APP_PASSWORD are not set in the server settings",
            HTTP_NOT_FOUND,
        )


class ConnectionNotFoundError(AppException):
    def __init__(self, mailbox_id: str) -> None:
        super().__init__(
            ErrorCode.CONNECTION_NOT_FOUND,
            f"Mailbox {mailbox_id} has no connection",
            HTTP_NOT_FOUND,
        )


class ScenarioNotFoundError(AppException):
    def __init__(self, scenario_id: str) -> None:
        super().__init__(
            ErrorCode.SCENARIO_NOT_FOUND, f"Scenario {scenario_id} was not found", HTTP_NOT_FOUND
        )


class ScenarioLimitReachedError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.SCENARIO_LIMIT_REACHED, f"Limit of {maximum} scenarios reached", HTTP_CONFLICT
        )


class ScenarioNotTestableError(AppException):
    def __init__(self) -> None:
        super().__init__(
            ErrorCode.SCENARIO_NOT_TESTABLE,
            "Only fetch scenarios can be tested; send scenarios would post real data",
            HTTP_CONFLICT,
        )


class ApiHostBlockedError(AppException):
    def __init__(self, host: str) -> None:
        super().__init__(
            ErrorCode.API_HOST_BLOCKED, f"Host {host} is not allowed", HTTP_BAD_REQUEST
        )


class ApiCallFailedError(AppException):
    def __init__(self, reason: str) -> None:
        super().__init__(
            ErrorCode.API_CALL_FAILED, f"The API call failed: {reason}", HTTP_BAD_GATEWAY
        )
