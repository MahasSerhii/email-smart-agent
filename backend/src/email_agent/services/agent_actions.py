import json

from email_agent.models.agent import AgentAction, ToolAction
from email_agent.models.json_types import JsonObject
from email_agent.services.agent_model import Parsed
from email_agent.utils.action_parser import parse_action


def compact_json(output: JsonObject) -> str:
    return json.dumps(output, ensure_ascii=False, separators=(",", ":"))


def describe_action(text: str) -> Parsed[AgentAction]:
    action = parse_action(text)
    if isinstance(action, ToolAction):
        summary: JsonObject = {"action": "tool", "tool": action.tool_name, "args": action.args}
    else:
        summary = {
            "action": "draft",
            "subject": action.draft.subject,
            "bodyChars": len(action.draft.body),
        }
    return Parsed(action, summary)
