import json
import logging
import time

from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType, ToolName
from email_agent.constants.limits import MILLISECONDS_PER_SECOND, OBSERVATION_MAX_CHARS
from email_agent.exceptions import ToolFailedError
from email_agent.models.agent import Observation, ToolAction, ToolCall
from email_agent.models.json_types import JsonObject
from email_agent.services.agent_actions import compact_json
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.agent_tools import AgentTools
from email_agent.services.escalation_step import EscalationStep
from email_agent.services.run_context import TOOL_FAILED_FALLBACK, RunContext
from email_agent.utils.eml_parser import parse_sender
from email_agent.utils.grounding import output_is_empty, output_is_grounded
from email_agent.utils.guardrails import VerdictKind, evaluate_tool_request
from email_agent.utils.text_util import truncate

logger = logging.getLogger(__name__)

REPEATED_CALL = "This exact call was already made. Use its result or write the draft."
ORDER_NUMBER_HINT = (
    " Ask the customer for the order number in the format ABC-1234 instead of guessing."
)


def _call_key(tool: str, args: JsonObject) -> str:
    return f"{tool}:{json.dumps(args, sort_keys=True)}"


class ToolStep:
    def __init__(
        self, recorder: AgentRecorder, tools: AgentTools, escalation: EscalationStep
    ) -> None:
        self._recorder = recorder
        self._tools = tools
        self._escalation = escalation

    async def handle(self, context: RunContext, action: ToolAction) -> bool:
        run_id = context.run.id
        verdict = evaluate_tool_request(action.tool_name, action.args)
        key = _call_key(action.tool_name, action.args)
        if verdict.kind is VerdictKind.ALLOWED and key in context.state.calls:
            await self._recorder.step(
                run_id,
                StepType.TOOL,
                action.tool_name,
                StepStatus.ERROR,
                action.args,
                {"reason": REPEATED_CALL},
            )
            context.state.observations.append(Observation(action.tool_name, False, REPEATED_CALL))
            return False
        context.state.calls.add(key)
        if verdict.kind is not VerdictKind.ALLOWED or verdict.call is None:
            forbidden = verdict.kind is VerdictKind.FORBIDDEN
            reason = verdict.reason
            if not forbidden and action.tool_name == ToolName.LOOKUP_ORDER:
                reason += ORDER_NUMBER_HINT
            if forbidden:
                context.state.blocked += 1
            await self._recorder.step(
                run_id,
                StepType.TOOL,
                action.tool_name,
                StepStatus.BLOCKED if forbidden else StepStatus.ERROR,
                action.args,
                {"reason": reason},
            )
            if forbidden:
                await self._recorder.log(
                    run_id,
                    AuditActor.SYSTEM,
                    AuditAction.TOOL_BLOCKED,
                    {"tool": action.tool_name, "reason": reason},
                )
            context.state.observations.append(Observation(action.tool_name, False, reason))
            return False
        return await self._run(context, verdict.call)

    async def _run(self, context: RunContext, call: ToolCall) -> bool:
        run_id = context.run.id
        started = time.monotonic()
        sender = parse_sender(context.email.sender)[1]
        try:
            outcome = await self._tools.execute(call, context.email.owner_id, sender)
        except ToolFailedError as error:
            await self._error(context, call, started, error.message)
            return False
        except Exception:
            logger.exception("Tool %s crashed", call.tool)
            await self._error(context, call, started, TOOL_FAILED_FALLBACK)
            return False
        duration = int((time.monotonic() - started) * MILLISECONDS_PER_SECOND)
        await self._recorder.step(
            run_id, StepType.TOOL, call.tool, StepStatus.OK, call.args, outcome.output, 0, duration
        )
        await self._recorder.log(
            run_id, AuditActor.AGENT, AuditAction.TOOL_CALL, {"tool": call.tool}
        )
        if outcome.escalation is not None:
            await self._escalation.finish(context, AuditActor.AGENT, outcome.escalation)
            return True
        summary = truncate(compact_json(outcome.output), OBSERVATION_MAX_CHARS)
        grounded = output_is_grounded(call.tool, outcome.output)
        empty = output_is_empty(call.tool, outcome.output)
        context.state.observations.append(
            Observation(call.tool, True, summary, grounded=grounded, empty=empty)
        )
        return False

    async def _error(
        self, context: RunContext, call: ToolCall, started: float, reason: str
    ) -> None:
        duration = int((time.monotonic() - started) * MILLISECONDS_PER_SECOND)
        await self._recorder.tool_error(context.run.id, call.tool, call.args, reason, duration)
        context.state.observations.append(Observation(call.tool, False, reason))
