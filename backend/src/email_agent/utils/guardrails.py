from dataclasses import dataclass
from enum import StrEnum

from pydantic import ValidationError

from email_agent.constants.enums import ToolName
from email_agent.constants.limits import FORBIDDEN_TOOL_HINTS, TOOL_ALLOWLIST
from email_agent.models.agent import TOOL_ARG_MODELS, ToolCall
from email_agent.models.json_types import JsonObject


class VerdictKind(StrEnum):
    ALLOWED = "allowed"
    FORBIDDEN = "forbidden"
    INVALID = "invalid"


@dataclass(frozen=True)
class ToolVerdict:
    kind: VerdictKind
    reason: str = ""
    call: ToolCall | None = None


def looks_dangerous(name: str) -> bool:
    lower = name.lower()
    return any(hint in lower for hint in FORBIDDEN_TOOL_HINTS)


def _allowlisted(name: str) -> ToolName | None:
    return next((tool for tool in TOOL_ALLOWLIST if tool.value == name), None)


def evaluate_tool_request(name: str, args: JsonObject) -> ToolVerdict:
    tool = _allowlisted(name)
    if tool is None:
        detail = "is a forbidden action" if looks_dangerous(name) else "is not on the allowlist"
        return ToolVerdict(VerdictKind.FORBIDDEN, f"Tool {name} {detail}")
    try:
        parsed = TOOL_ARG_MODELS[tool].model_validate(args)
    except ValidationError as error:
        reason = "; ".join(
            f"{'.'.join(str(part) for part in issue['loc'])}: {issue['msg']}"
            for issue in error.errors()
        )
        return ToolVerdict(VerdictKind.INVALID, reason)
    clean: JsonObject = parsed.model_dump(mode="json")
    return ToolVerdict(VerdictKind.ALLOWED, call=ToolCall(tool=tool, args=clean))
