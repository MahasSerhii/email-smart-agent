from email_agent.config import Settings
from email_agent.exceptions import LlmFailedError
from email_agent.models.llm import ModelChoice, TranscribeInput
from email_agent.providers.openai_provider import OpenAiProvider

OLLAMA_PLACEHOLDER_KEY = "ollama"
NO_TRANSCRIPTION = (
    "Server-side transcription is not available with Ollama; use the browser dictation engine."
)


class OllamaProvider(OpenAiProvider):
    def __init__(self, settings: Settings, choice: ModelChoice) -> None:
        super().__init__(
            settings,
            choice,
            base_url=settings.LLM_BASE_URL,
            api_key=settings.LLM_API_KEY or OLLAMA_PLACEHOLDER_KEY,
        )

    async def transcribe(self, request: TranscribeInput) -> str:
        raise LlmFailedError(NO_TRANSCRIPTION)
