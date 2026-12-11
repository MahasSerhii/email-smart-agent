import base64

from openai import AsyncOpenAI

from email_agent.config import Settings
from email_agent.constants.prompts import VISION_PROMPT
from email_agent.exceptions import LlmFailedError
from email_agent.models.llm import (
    ChatPrompt,
    Completion,
    ImageInput,
    LlmProvider,
    TranscribeInput,
)

NO_CONTENT = "The model returned no content"


class OpenAiProvider(LlmProvider):
    def __init__(
        self, settings: Settings, base_url: str | None = None, api_key: str | None = None
    ) -> None:
        self._settings = settings
        self._client = AsyncOpenAI(
            api_key=api_key or settings.LLM_API_KEY or None, base_url=base_url or None
        )

    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion:
        response = await self._client.chat.completions.create(
            model=self._settings.LLM_CHAT_MODEL,
            messages=[
                {"role": "system", "content": prompt.system},
                {"role": "user", "content": prompt.user},
            ],
            temperature=0,
            timeout=timeout_seconds,
        )
        text = response.choices[0].message.content if response.choices else None
        if text is None:
            raise LlmFailedError(NO_CONTENT)
        usage = response.usage
        return Completion(
            text=text,
            tokens_in=usage.prompt_tokens if usage else 0,
            tokens_out=usage.completion_tokens if usage else 0,
        )

    async def transcribe(self, request: TranscribeInput) -> str:
        result = await self._client.audio.transcriptions.create(
            model=self._settings.LLM_TRANSCRIPTION_MODEL,
            file=(request.filename, request.audio),
            language=request.language,
        )
        return result.text

    async def describe_image(self, image: ImageInput) -> str:
        encoded = base64.b64encode(image.data).decode("ascii")
        response = await self._client.chat.completions.create(
            model=self._settings.LLM_VISION_MODEL or self._settings.LLM_CHAT_MODEL,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": VISION_PROMPT},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:{image.content_type};base64,{encoded}"},
                        },
                    ],
                }
            ],
            temperature=0,
        )
        text = response.choices[0].message.content if response.choices else None
        if text is None:
            raise LlmFailedError(NO_CONTENT)
        return text
