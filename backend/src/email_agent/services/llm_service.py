import logging
import time
from collections.abc import Awaitable, Callable

from email_agent.config import Settings
from email_agent.constants.enums import UsageKind
from email_agent.exceptions import (
    AppException,
    BudgetExceededError,
    LlmDisabledError,
    LlmFailedError,
)
from email_agent.models.llm import (
    ChatPrompt,
    ImageInput,
    LlmProvider,
    MeteredCompletion,
    ModelChoice,
    TranscribeInput,
)
from email_agent.models.usage import LlmCallRecord
from email_agent.repositories.usage import UsageRepository
from email_agent.utils.cost import estimate_cost_usd
from email_agent.utils.token_counter import count_prompt_tokens, count_tokens

logger = logging.getLogger(__name__)

GENERIC_FAILURE = "The AI provider failed. Try again."
MILLISECONDS = 1000
IMAGE_TOKEN_ESTIMATE = 800


class LlmService:
    def __init__(
        self,
        provider: LlmProvider,
        usage: UsageRepository,
        settings: Settings,
        choice: ModelChoice,
    ) -> None:
        self._provider = provider
        self._choice = choice
        self._usage = usage
        self._settings = settings

    @property
    def chat_model(self) -> str:
        return self._choice.chat

    async def assert_available(self) -> None:
        if self._settings.LLM_KILL_SWITCH:
            raise LlmDisabledError
        if await self._usage.month_to_date_cost_usd() >= self._settings.MONTHLY_BUDGET_USD:
            raise BudgetExceededError

    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> MeteredCompletion:
        await self.assert_available()
        started = time.monotonic()
        completion = await self._guard(lambda: self._provider.complete(prompt, timeout_seconds))
        tokens_in, tokens_out = completion.tokens_in, completion.tokens_out
        if tokens_in == 0 and tokens_out == 0:
            tokens_in, tokens_out = count_prompt_tokens(prompt), count_tokens(completion.text)
        latency_ms = int((time.monotonic() - started) * MILLISECONDS)
        cost = await self._meter(UsageKind.CHAT, self.chat_model, tokens_in, tokens_out, latency_ms)
        return MeteredCompletion(
            text=completion.text,
            tokens_in=tokens_in,
            tokens_out=tokens_out,
            cost_usd=cost,
            latency_ms=latency_ms,
            model=self.chat_model,
        )

    async def transcribe(self, request: TranscribeInput) -> str:
        await self.assert_available()
        started = time.monotonic()
        text = await self._guard(lambda: self._provider.transcribe(request))
        latency_ms = int((time.monotonic() - started) * MILLISECONDS)
        await self._meter(
            UsageKind.TRANSCRIPTION, self._settings.LLM_TRANSCRIPTION_MODEL, 0, 0, latency_ms
        )
        return text

    async def describe_image(self, image: ImageInput) -> str:
        await self.assert_available()
        started = time.monotonic()
        text = await self._guard(lambda: self._provider.describe_image(image))
        latency_ms = int((time.monotonic() - started) * MILLISECONDS)
        model = self._choice.vision_or_chat
        await self._meter(
            UsageKind.CHAT, model, IMAGE_TOKEN_ESTIMATE, count_tokens(text), latency_ms
        )
        return text

    async def _guard[Result](self, call: Callable[[], Awaitable[Result]]) -> Result:
        try:
            return await call()
        except TimeoutError:
            raise
        except AppException:
            raise
        except Exception as error:
            logger.exception("LLM call failed")
            raise LlmFailedError(GENERIC_FAILURE) from error

    async def _meter(
        self, kind: UsageKind, model: str, tokens_in: int, tokens_out: int, latency_ms: int
    ) -> float:
        cost = estimate_cost_usd(kind, tokens_in, tokens_out, self._settings)
        await self._usage.record(
            LlmCallRecord(
                kind=kind,
                model=model,
                tokens_in=tokens_in,
                tokens_out=tokens_out,
                cost_usd=cost,
                latency_ms=latency_ms,
            )
        )
        logger.info("llm_call kind=%s model=%s tokens=%s", kind, model, tokens_in + tokens_out)
        return cost
