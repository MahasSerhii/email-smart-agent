import pytest

from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.exceptions import AgentOutputInvalidError
from email_agent.models.agent import DraftAction, ToolAction
from email_agent.utils.action_parser import parse_action, parse_classification


def test_parses_classification() -> None:
    result = parse_classification(
        '{"category": "order_status", "urgency": "high", "language": "de"}'
    )
    assert result.category is EmailCategory.ORDER_STATUS
    assert result.urgency is Urgency.HIGH
    assert result.language == "de"


def test_rejects_unknown_category() -> None:
    with pytest.raises(AgentOutputInvalidError):
        parse_classification('{"category": "spam", "urgency": "low", "language": "en"}')


def test_rejects_text_without_json() -> None:
    with pytest.raises(AgentOutputInvalidError):
        parse_action("I will draft a reply")


def test_parses_tool_action() -> None:
    action = parse_action(
        '{"action": "tool", "tool": "lookup_order", "args": {"orderId": "ORD-1001"}}'
    )
    assert isinstance(action, ToolAction)
    assert action.tool_name == "lookup_order"
    assert action.args == {"orderId": "ORD-1001"}


def test_parses_draft_action_and_trims() -> None:
    action = parse_action('{"action": "draft", "subject": " Re: Hi ", "body": " Hello \\n"}')
    assert isinstance(action, DraftAction)
    assert action.draft.subject == "Re: Hi"
    assert action.draft.body == "Hello"


def test_rejects_empty_draft() -> None:
    with pytest.raises(AgentOutputInvalidError):
        parse_action('{"action": "draft", "subject": "", "body": "x"}')


def test_rejects_unknown_action() -> None:
    with pytest.raises(AgentOutputInvalidError):
        parse_action('{"action": "send"}')


def test_accepts_tool_name_used_as_action_with_flat_args() -> None:
    action = parse_action('{"action": "search_knowledge_base", "query": "gloves"}')
    assert isinstance(action, ToolAction)
    assert action.tool_name == "search_knowledge_base"
    assert action.args == {"query": "gloves"}


def test_accepts_tool_name_used_as_action_with_nested_args() -> None:
    action = parse_action('{"action": "lookup_order", "args": {"orderId": "ORD-1001"}}')
    assert isinstance(action, ToolAction)
    assert action.args == {"orderId": "ORD-1001"}


def test_accepts_missing_action_when_tool_or_draft_fields_are_present() -> None:
    assert isinstance(parse_action('{"tool": "check_calendar", "args": {}}'), ToolAction)
    assert isinstance(parse_action('{"subject": "Re: Hi", "body": "Hello"}'), DraftAction)
