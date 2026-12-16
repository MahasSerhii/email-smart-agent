from email_agent.constants.enums import ErrorCode
from email_agent.exceptions import HTTP_CONFLICT, HTTP_NOT_FOUND, HTTP_UNPROCESSABLE, AppException


class SourceNotFoundError(AppException):
    def __init__(self, source_id: str) -> None:
        super().__init__(
            ErrorCode.SOURCE_NOT_FOUND, f"Data source {source_id} was not found", HTTP_NOT_FOUND
        )


class TooManySourcesError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.TOO_MANY_SOURCES,
            f"You can keep at most {maximum} data sources",
            HTTP_CONFLICT,
        )


class SourcePageUnreadableError(AppException):
    def __init__(self, host: str, reason: str) -> None:
        super().__init__(
            ErrorCode.SOURCE_PAGE_UNREADABLE,
            f"The page on {host} could not be read: {reason}",
            HTTP_UNPROCESSABLE,
        )
