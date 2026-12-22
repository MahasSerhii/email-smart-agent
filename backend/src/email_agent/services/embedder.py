import logging

import httpx
from openai import AsyncOpenAI, OpenAIError

from email_agent.config import LlmProviderName, Settings
from email_agent.constants.limits import EMBED_BATCH_SIZE, EMBED_TIMEOUT_SECONDS

logger = logging.getLogger(__name__)

OLLAMA_PLACEHOLDER_KEY = "ollama"
REAL_PROVIDERS = (LlmProviderName.OPENAI, LlmProviderName.OLLAMA)


class Embedder:
    def __init__(self, settings: Settings) -> None:
        self._model = settings.EMBEDDING_MODEL.strip()
        self._enabled = bool(self._model) and settings.LLM_PROVIDER in REAL_PROVIDERS
        self._client = AsyncOpenAI(
            api_key=settings.LLM_API_KEY or OLLAMA_PLACEHOLDER_KEY,
            base_url=settings.LLM_BASE_URL or None,
        )

    @property
    def enabled(self) -> bool:
        return self._enabled

    @property
    def active_model(self) -> str:
        return self._model if self._enabled else ""

    @property
    def model(self) -> str:
        return self._model

    async def embed(self, texts: list[str]) -> list[list[float]] | None:
        if not self._enabled or not texts:
            return None
        vectors: list[list[float]] = []
        try:
            for start in range(0, len(texts), EMBED_BATCH_SIZE):
                response = await self._client.embeddings.create(
                    model=self._model,
                    input=texts[start : start + EMBED_BATCH_SIZE],
                    timeout=EMBED_TIMEOUT_SECONDS,
                )
                vectors.extend(item.embedding for item in response.data)
        except (OpenAIError, httpx.HTTPError):
            logger.warning("Embedding request failed, falling back to word search", exc_info=True)
            return None
        return vectors if len(vectors) == len(texts) else None
