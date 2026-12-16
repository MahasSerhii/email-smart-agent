from dataclasses import dataclass

from email_agent.models.agent import RunState
from email_agent.models.domain import EmailRow, RunRow
from email_agent.utils.prompt_builder import MaskedEmail

POLICY_REASON = "This topic needs a person: legal and payment emails are never drafted."
STEP_LIMIT_REASON = "The agent used all its tool calls without reaching a draft."
BLOCKED_REASON = "The email led the agent to ask for forbidden actions repeatedly."
UNEXPECTED_FAILURE = "The agent failed unexpectedly"
TOOL_FAILED_FALLBACK = "Tool failed"


@dataclass(frozen=True)
class RunContext:
    run: RunRow
    email: EmailRow
    masked: MaskedEmail
    state: RunState
