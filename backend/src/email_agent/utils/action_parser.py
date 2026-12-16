from pydantic import ValidationError

from email_agent.constants.enums import ToolName
from email_agent.constants.limits import DRAFT_BODY_MAX_LENGTH, SUBJECT_MAX_LENGTH
from email_agent.exceptions import AgentOutputInvalidError
from email_agent.models.agent import (
    AgentAction,
    Classification,
    DraftAction,
    DraftContent,
    ToolAction,
    ToolRequest,
)
from email_agent.utils.json_extract import extract_json_object

NO_JSON = "The model reply contained no JSON object"
NOT_OBJECT = "The model reply must be a JSON object"
UNKNOWN_ACTION = "action must be tool or draft"
EMPTY_FIELD = "subject and body must be non-empty text"
FIELD_TOO_LONG = "subject or body is too long"
ACTION_KEY = "action"
DRAFT_KEY = "draft"
TOOL_KEY = "tool"
SUBJECT_KEY = "subject"
BODY_KEY = "body"


def _issues(error: ValidationError) -> str:
    return "; ".join(
        f"{'.'.join(str(part) for part in issue['loc'])}: {issue['msg']}"
        for issue in error.errors()
    )


def _object_from(text: str) -> dict[str, object]:
    json_value = extract_json_object(text)
    if json_value is None:
        raise AgentOutputInvalidError(NO_JSON)
    if not isinstance(json_value, dict):
        raise AgentOutputInvalidError(NOT_OBJECT)
    return dict(json_value)


def parse_classification(text: str) -> Classification:
    try:
        return Classification.model_validate(_object_from(text))
    except ValidationError as error:
        raise AgentOutputInvalidError(_issues(error)) from error


def _draft_from(data: dict[str, object]) -> DraftAction:
    subject = data.get(SUBJECT_KEY)
    body = data.get(BODY_KEY)
    if not isinstance(subject, str) or not isinstance(body, str):
        raise AgentOutputInvalidError(EMPTY_FIELD)
    content = DraftContent(subject=subject.strip(), body=body.strip())
    if not content.subject or not content.body:
        raise AgentOutputInvalidError(EMPTY_FIELD)
    if len(content.subject) > SUBJECT_MAX_LENGTH or len(content.body) > DRAFT_BODY_MAX_LENGTH:
        raise AgentOutputInvalidError(FIELD_TOO_LONG)
    return DraftAction(draft=content)


ARGS_KEY = "args"
TOOL_NAMES = frozenset(str(name) for name in ToolName)


def _normalised(data: dict[str, object]) -> dict[str, object]:
    kind = data.get(ACTION_KEY)
    if isinstance(kind, str) and kind in TOOL_NAMES:
        nested = data.get(ARGS_KEY)
        args = (
            nested
            if isinstance(nested, dict)
            else {key: value for key, value in data.items() if key != ACTION_KEY}
        )
        return {ACTION_KEY: TOOL_KEY, TOOL_KEY: kind, ARGS_KEY: args}
    if kind is None and isinstance(data.get(TOOL_KEY), str):
        return {**data, ACTION_KEY: TOOL_KEY}
    if kind is None and SUBJECT_KEY in data and BODY_KEY in data:
        return {**data, ACTION_KEY: DRAFT_KEY}
    return data


def parse_action(text: str) -> AgentAction:
    data = _normalised(_object_from(text))
    kind = data.get(ACTION_KEY)
    if kind == DRAFT_KEY:
        return _draft_from(data)
    if kind != TOOL_KEY:
        raise AgentOutputInvalidError(UNKNOWN_ACTION)
    try:
        request = ToolRequest.model_validate(data)
    except ValidationError as error:
        raise AgentOutputInvalidError(_issues(error)) from error
    return ToolAction(tool_name=request.tool, args=request.args)
