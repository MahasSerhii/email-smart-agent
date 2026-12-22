import asyncio
import time
from collections.abc import Callable
from dataclasses import dataclass, replace

from email_agent.constants.enums import AgentTask, AuditAction, AuditActor, StepStatus, StepType
from email_agent.constants.limits import MILLISECONDS_PER_SECOND, STEP_PREVIEW_CHARS
from email_agent.exceptions import AgentOutputInvalidError, AgentTimeoutError
from email_agent.models.agent import RunState
from email_agent.models.json_types import JsonObject
from email_agent.models.llm import ChatPrompt
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.llm_service import LlmService
from email_agent.utils.text_util import truncate

RETRY_NOTE = "Your previous reply was invalid:"
RETRY_SUFFIX = "Reply with one valid JSON object only."


@dataclass(frozen=True)
class Parsed[Result]:
    result: Result
    summary: JsonObject


@dataclass(frozen=True)
class AskRequest:
    name: AgentTask
    prompt: ChatPrompt
    retries: int


class AgentModel:
    def __init__(self, llm: LlmService, recorder: AgentRecorder, step_timeout_ms: int) -> None:
        self._llm = llm
        self._recorder = recorder
        self._timeout = step_timeout_ms / MILLISECONDS_PER_SECOND

    async def ask[Result](
        self,
        state: RunState,
        request: AskRequest,
        parse: Callable[[str], Parsed[Result]],
    ) -> Result:
        prompt = request.prompt
        attempt = 0
        while True:
            started = time.monotonic()
            try:
                async with asyncio.timeout(self._timeout):
                    completion = await self._llm.complete(prompt, self._timeout)
            except TimeoutError as error:
                raise AgentTimeoutError(request.name) from error
            tokens = completion.tokens_in + completion.tokens_out
            state.tokens += tokens
            state.cost_usd += completion.cost_usd
            duration = int((time.monotonic() - started) * MILLISECONDS_PER_SECOND)
            try:
                parsed = parse(completion.text)
            except AgentOutputInvalidError as error:
                await self._recorder.step(
                    state.run_id,
                    StepType.LLM,
                    request.name,
                    StepStatus.ERROR,
                    {"task": request.name, "attempt": attempt},
                    {
                        "error": error.message,
                        "reply": truncate(completion.text, STEP_PREVIEW_CHARS),
                    },
                    tokens,
                    duration,
                )
                if attempt >= request.retries:
                    raise
                attempt += 1
                note = f"{RETRY_NOTE} {error.message}. {RETRY_SUFFIX}"
                prompt = replace(request.prompt, user=f"{request.prompt.user}\n\n{note}")
                continue
            await self._recorder.step(
                state.run_id,
                StepType.LLM,
                request.name,
                StepStatus.OK,
                {"task": request.name, "attempt": attempt},
                parsed.summary,
                tokens,
                duration,
            )
            await self._recorder.log(
                state.run_id,
                AuditActor.AGENT,
                AuditAction.LLM_CALL,
                {"task": request.name, "model": completion.model, "tokens": tokens},
            )
            return parsed.result
