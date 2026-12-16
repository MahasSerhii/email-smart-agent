from email_agent.constants.enums import ErrorCode
from email_agent.exceptions import HTTP_CONFLICT, HTTP_NOT_FOUND, AppException


class OutboxNotFoundError(AppException):
    def __init__(self, outbox_id: str) -> None:
        super().__init__(
            ErrorCode.OUTBOX_NOT_FOUND, f"Outbox message {outbox_id} was not found", HTTP_NOT_FOUND
        )


class OutboxNotCancellableError(AppException):
    def __init__(self, outbox_id: str) -> None:
        super().__init__(
            ErrorCode.OUTBOX_NOT_CANCELLABLE,
            f"Outbox message {outbox_id} is already sent or cancelled",
            HTTP_CONFLICT,
        )
