import logging
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHttpException

from email_agent.api.schemas.errors import ErrorBody, ErrorDetail, FieldErrorBody
from email_agent.constants.enums import ErrorCode
from email_agent.exceptions import (
    HTTP_BAD_REQUEST,
    HTTP_INTERNAL,
    HTTP_TOO_LARGE,
    AppException,
)

logger = logging.getLogger(__name__)

REQUEST_ID_HEADER = "x-request-id"


def _request_id(request: Request) -> str:
    return request.headers.get(REQUEST_ID_HEADER) or str(uuid.uuid4())


def _response(
    status: int,
    code: ErrorCode,
    message: str,
    request_id: str,
    fields: list[FieldErrorBody] | None = None,
) -> JSONResponse:
    body = ErrorBody(
        error=ErrorDetail(code=code, message=message, request_id=request_id, fields=fields)
    )
    return JSONResponse(
        status_code=status, content=body.model_dump(mode="json", by_alias=True, exclude_none=True)
    )


async def _app_exception(request: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, AppException)
    fields = (
        [FieldErrorBody(path=item.path, message=item.message) for item in error.fields]
        if error.fields
        else None
    )
    return _response(error.status, error.code, error.message, _request_id(request), fields)


async def _validation(request: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, RequestValidationError)
    fields = [
        FieldErrorBody(path=".".join(str(part) for part in item["loc"][1:]), message=item["msg"])
        for item in error.errors()
    ]
    return _response(
        HTTP_BAD_REQUEST,
        ErrorCode.VALIDATION_FAILED,
        "Request validation failed",
        _request_id(request),
        fields,
    )


async def _http(request: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, StarletteHttpException)
    code = (
        ErrorCode.EMAIL_TOO_LARGE
        if error.status_code == HTTP_TOO_LARGE
        else ErrorCode.VALIDATION_FAILED
    )
    if error.status_code >= HTTP_INTERNAL:
        code = ErrorCode.INTERNAL_ERROR
    return _response(error.status_code, code, str(error.detail), _request_id(request))


async def _unexpected(request: Request, error: Exception) -> JSONResponse:
    logger.error("%s %s failed", request.method, request.url.path, exc_info=error)
    return _response(
        HTTP_INTERNAL, ErrorCode.INTERNAL_ERROR, "Internal server error", _request_id(request)
    )


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppException, _app_exception)
    app.add_exception_handler(RequestValidationError, _validation)
    app.add_exception_handler(StarletteHttpException, _http)
    app.add_exception_handler(Exception, _unexpected)
