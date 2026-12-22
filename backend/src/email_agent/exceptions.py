from email_agent.constants.enums import ErrorCode, ToolName

HTTP_BAD_REQUEST = 400
HTTP_UNAUTHORIZED = 401
HTTP_NOT_FOUND = 404
HTTP_CONFLICT = 409
HTTP_TOO_LARGE = 413
HTTP_UNSUPPORTED = 415
HTTP_UNPROCESSABLE = 422
HTTP_BAD_GATEWAY = 502
HTTP_UNAVAILABLE = 503
HTTP_GATEWAY_TIMEOUT = 504
HTTP_INTERNAL = 500


class FieldError:
    def __init__(self, path: str, message: str) -> None:
        self.path = path
        self.message = message


class AppException(Exception):
    def __init__(
        self,
        code: ErrorCode,
        message: str,
        status: int,
        fields: list[FieldError] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.fields = fields


class ValidationFailedError(AppException):
    def __init__(self, fields: list[FieldError]) -> None:
        super().__init__(
            ErrorCode.VALIDATION_FAILED, "Request validation failed", HTTP_BAD_REQUEST, fields
        )


class SessionRequiredError(AppException):
    def __init__(self) -> None:
        super().__init__(
            ErrorCode.SESSION_REQUIRED, "A valid session id is required", HTTP_UNAUTHORIZED
        )


class EmailNotFoundError(AppException):
    def __init__(self, email_id: str) -> None:
        super().__init__(
            ErrorCode.EMAIL_NOT_FOUND, f"Email {email_id} was not found", HTTP_NOT_FOUND
        )


class DraftNotFoundError(AppException):
    def __init__(self, draft_id: str) -> None:
        super().__init__(
            ErrorCode.DRAFT_NOT_FOUND, f"Draft {draft_id} was not found", HTTP_NOT_FOUND
        )


class DraftAlreadyReviewedError(AppException):
    def __init__(self, draft_id: str) -> None:
        super().__init__(
            ErrorCode.DRAFT_ALREADY_REVIEWED,
            f"Draft {draft_id} was already reviewed",
            HTTP_CONFLICT,
        )


class EmailTooLargeError(AppException):
    def __init__(self, max_chars: int) -> None:
        super().__init__(
            ErrorCode.EMAIL_TOO_LARGE, f"Email exceeds {max_chars} characters", HTTP_TOO_LARGE
        )


class UnsupportedFileTypeError(AppException):
    def __init__(self, name: str) -> None:
        super().__init__(
            ErrorCode.UNSUPPORTED_FILE_TYPE, f"File {name} is not an .eml file", HTTP_UNSUPPORTED
        )


class TooManyEmailsError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.TOO_MANY_EMAILS, f"Limit of {maximum} emails reached", HTTP_CONFLICT
        )


class RunInProgressError(AppException):
    def __init__(self, email_id: str) -> None:
        super().__init__(
            ErrorCode.RUN_IN_PROGRESS, f"Email {email_id} is still being processed", HTTP_CONFLICT
        )


class BudgetExceededError(AppException):
    def __init__(self) -> None:
        super().__init__(ErrorCode.BUDGET_EXCEEDED, "Monthly budget is used up", HTTP_UNAVAILABLE)


class LlmDisabledError(AppException):
    def __init__(self) -> None:
        super().__init__(ErrorCode.LLM_DISABLED, "LLM calls are switched off", HTTP_UNAVAILABLE)


class LlmFailedError(AppException):
    def __init__(self, message: str) -> None:
        super().__init__(ErrorCode.LLM_FAILED, message, HTTP_BAD_GATEWAY)


class ModelNotAvailableError(AppException):
    def __init__(self, name: str) -> None:
        super().__init__(
            ErrorCode.MODEL_NOT_AVAILABLE,
            f"Model {name} is not installed on the provider",
            HTTP_BAD_REQUEST,
        )


class AgentOutputInvalidError(AppException):
    def __init__(self, message: str) -> None:
        super().__init__(ErrorCode.AGENT_OUTPUT_INVALID, message, HTTP_BAD_GATEWAY)


class AgentTimeoutError(AppException):
    def __init__(self, task: str) -> None:
        super().__init__(
            ErrorCode.AGENT_TIMEOUT, f"The {task} step timed out", HTTP_GATEWAY_TIMEOUT
        )


class ToolFailedError(AppException):
    def __init__(self, tool: ToolName, message: str) -> None:
        super().__init__(ErrorCode.TOOL_FAILED, f"{tool}: {message}", HTTP_BAD_GATEWAY)


class AudioInvalidError(AppException):
    def __init__(self, message: str) -> None:
        super().__init__(ErrorCode.AUDIO_INVALID, message, HTTP_BAD_REQUEST)


class TemplateNotFoundError(AppException):
    def __init__(self, template_id: str) -> None:
        super().__init__(
            ErrorCode.TEMPLATE_NOT_FOUND, f"Template {template_id} was not found", HTTP_NOT_FOUND
        )


class TemplateDisabledError(AppException):
    def __init__(self, template_id: str) -> None:
        super().__init__(
            ErrorCode.TEMPLATE_DISABLED, f"Template {template_id} is hidden", HTTP_CONFLICT
        )


class TemplateLimitReachedError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.TEMPLATE_LIMIT_REACHED, f"Limit of {maximum} templates reached", HTTP_CONFLICT
        )


class MailboxNotFoundError(AppException):
    def __init__(self, mailbox_id: str) -> None:
        super().__init__(
            ErrorCode.MAILBOX_NOT_FOUND, f"Mailbox {mailbox_id} was not found", HTTP_NOT_FOUND
        )


class MailboxLimitReachedError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.MAILBOX_LIMIT_REACHED, f"Limit of {maximum} mailboxes reached", HTTP_CONFLICT
        )


class LabelNotFoundError(AppException):
    def __init__(self, label_id: str) -> None:
        super().__init__(
            ErrorCode.LABEL_NOT_FOUND, f"Label {label_id} was not found", HTTP_NOT_FOUND
        )


class LabelLimitReachedError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.LABEL_LIMIT_REACHED, f"Limit of {maximum} labels reached", HTTP_CONFLICT
        )


class CommentNotFoundError(AppException):
    def __init__(self, comment_id: str) -> None:
        super().__init__(
            ErrorCode.COMMENT_NOT_FOUND, f"Comment {comment_id} was not found", HTTP_NOT_FOUND
        )


class TooManyCommentsError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.TOO_MANY_COMMENTS, f"Limit of {maximum} comments reached", HTTP_CONFLICT
        )


class AttachmentNotFoundError(AppException):
    def __init__(self, attachment_id: str) -> None:
        super().__init__(
            ErrorCode.ATTACHMENT_NOT_FOUND,
            f"Attachment {attachment_id} was not found",
            HTTP_NOT_FOUND,
        )


class AttachmentUnsupportedError(AppException):
    def __init__(self, name: str) -> None:
        super().__init__(
            ErrorCode.ATTACHMENT_UNSUPPORTED,
            f"File {name} is not a supported attachment",
            HTTP_UNSUPPORTED,
        )


class AttachmentTooLargeError(AppException):
    def __init__(self, name: str, maximum: int) -> None:
        super().__init__(
            ErrorCode.ATTACHMENT_TOO_LARGE,
            f"File {name} is larger than {maximum} bytes",
            HTTP_TOO_LARGE,
        )


class AttachmentUnreadableError(AppException):
    def __init__(self, name: str) -> None:
        super().__init__(
            ErrorCode.ATTACHMENT_UNREADABLE,
            f"File {name} could not be read",
            HTTP_UNPROCESSABLE,
        )


class TooManyAttachmentsError(AppException):
    def __init__(self, maximum: int) -> None:
        super().__init__(
            ErrorCode.TOO_MANY_ATTACHMENTS,
            f"An email can have at most {maximum} attachments",
            HTTP_CONFLICT,
        )
