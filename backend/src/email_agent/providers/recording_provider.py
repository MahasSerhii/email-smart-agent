from email_agent.models.llm import (
    ChatPrompt,
    Completion,
    ImageInput,
    LlmProvider,
    TranscribeInput,
)
from email_agent.providers.replay_provider import Recording, recording_path

JSON_INDENT = 2


class RecordingProvider(LlmProvider):
    def __init__(self, inner: LlmProvider, eval_dir: str) -> None:
        self._inner = inner
        self._eval_dir = eval_dir

    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion:
        completion = await self._inner.complete(prompt, timeout_seconds)
        path = recording_path(self._eval_dir, prompt)
        path.parent.mkdir(parents=True, exist_ok=True)
        recording = Recording(
            text=completion.text, tokens_in=completion.tokens_in, tokens_out=completion.tokens_out
        )
        path.write_text(recording.model_dump_json(indent=JSON_INDENT) + "\n", encoding="utf-8")
        return completion

    async def list_models(self) -> list[str]:
        return await self._inner.list_models()

    async def transcribe(self, request: TranscribeInput) -> str:
        return await self._inner.transcribe(request)

    async def describe_image(self, image: ImageInput) -> str:
        return await self._inner.describe_image(image)
