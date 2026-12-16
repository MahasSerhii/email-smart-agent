from email_agent.constants.enums import ErrorCode
from email_agent.exceptions import HTTP_CONFLICT, HTTP_NOT_FOUND, AppException


class PriorityRuleNotFoundError(AppException):
    def __init__(self, rule_id: str) -> None:
        super().__init__(
            ErrorCode.PRIORITY_RULE_NOT_FOUND,
            f"Priority rule {rule_id} was not found",
            HTTP_NOT_FOUND,
        )


class PriorityLevelNotFoundError(AppException):
    def __init__(self, level_id: str) -> None:
        super().__init__(
            ErrorCode.PRIORITY_LEVEL_NOT_FOUND,
            f"Priority level {level_id} was not found",
            HTTP_NOT_FOUND,
        )


class PriorityLimitReachedError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.PRIORITY_LIMIT_REACHED, f"Limit of {maximum} entries reached", HTTP_CONFLICT
        )
