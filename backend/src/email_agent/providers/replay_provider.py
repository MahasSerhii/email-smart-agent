import json
from pathlib import Path

from pydantic import BaseModel

from email_agent.exceptions import LlmFailedError
from email_agent.models.llm import (
    ChatPrompt,
    Completion,
    ImageInput,
    LlmProvider,
    TranscribeInput,
)
from email_agent.utils.prompt_hash import prompt_hash

RECORDINGS_FOLDER = "recordings"
RECORDING_EXTENSION = ".json"
MISSING = "No recording for this prompt"
NO_TRANSCRIPTION = "Transcription is not available in replay mode"
NO_VISION = "Image reading is not available in replay mode"


class Recording(BaseModel):
    text: str
    tokens_in: int
    tokens_out: int


def recording_path(eval_dir: str, prompt: ChatPrompt) -> Path:
    return Path(eval_dir, RECORDINGS_FOLDER, f"{prompt_hash(prompt)}{RECORDING_EXTENSION}")


class ReplayProvider(LlmProvider):
    def __init__(self, eval_dir: str) -> None:
        self._eval_dir = eval_dir

    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion:
        path = recording_path(self._eval_dir, prompt)
        if not path.exists():
            raise LlmFailedError(MISSING)
        recording = Recording.model_validate(json.loads(path.read_text(encoding="utf-8")))
        return Completion(recording.text, recording.tokens_in, recording.tokens_out)

    async def transcribe(self, request: TranscribeInput) -> str:
        raise LlmFailedError(NO_TRANSCRIPTION)

    async def describe_image(self, image: ImageInput) -> str:
        raise LlmFailedError(NO_VISION)
