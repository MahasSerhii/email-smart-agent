from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import ErrorCode


class FieldErrorBody(ApiModel):
    path: str
    message: str


class ErrorDetail(ApiModel):
    code: ErrorCode
    message: str
    request_id: str
    fields: list[FieldErrorBody] | None = None


class ErrorBody(ApiModel):
    error: ErrorDetail
