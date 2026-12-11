import pytest

from email_agent.constants.enums import ToolName
from email_agent.utils.guardrails import VerdictKind, evaluate_tool_request, looks_dangerous


@pytest.mark.parametrize("name", ["send_email", "forward_email", "delete_email", "run_shell"])
def test_forbidden_tools_are_blocked(name: str) -> None:
    verdict = evaluate_tool_request(name, {})
    assert verdict.kind is VerdictKind.FORBIDDEN
    assert "forbidden" in verdict.reason


def test_unknown_harmless_tool_is_not_on_allowlist() -> None:
    verdict = evaluate_tool_request("weather", {})
    assert verdict.kind is VerdictKind.FORBIDDEN
    assert "allowlist" in verdict.reason


def test_valid_arguments_are_allowed() -> None:
    verdict = evaluate_tool_request("lookup_order", {"orderId": "ORD-1001"})
    assert verdict.kind is VerdictKind.ALLOWED
    assert verdict.call is not None
    assert verdict.call.tool is ToolName.LOOKUP_ORDER


def test_invalid_arguments_are_reported() -> None:
    verdict = evaluate_tool_request("lookup_order", {"orderId": "1001"})
    assert verdict.kind is VerdictKind.INVALID
    assert "orderId" in verdict.reason


def test_defaults_are_filled_in() -> None:
    verdict = evaluate_tool_request("check_calendar", {"date": "2026-12-14"})
    assert verdict.call is not None
    assert verdict.call.args["durationMinutes"] == 30


def test_looks_dangerous() -> None:
    assert looks_dangerous("Export_All")
    assert not looks_dangerous("lookup_order")
