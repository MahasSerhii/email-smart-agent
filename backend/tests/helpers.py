import json
from collections.abc import Callable
from uuid import UUID

from email_agent.constants.enums import EmailSource
from email_agent.container import Container
from email_agent.exceptions import LlmFailedError
from email_agent.models.domain import DraftRow, RunRow
from email_agent.models.llm import (
    ChatPrompt,
    Completion,
    ImageInput,
    LlmProvider,
    TranscribeInput,
)
from email_agent.services.emails_service import RunOptions

CLASSIFY_MARKER = "TASK: classify"
DEFAULT_OPTIONS = RunOptions()


class ScriptedProvider(LlmProvider):
    def __init__(
        self,
        classify: dict[str, str] | None = None,
        act: Callable[[int], str] | None = None,
    ) -> None:
        self._classify = classify or {"category": "other", "urgency": "normal", "language": "en"}
        self._act = act or (
            lambda _: json.dumps({"action": "draft", "subject": "Re", "body": "Hi"})
        )
        self.act_calls = 0
        self.prompts: list[ChatPrompt] = []

    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion:
        self.prompts.append(prompt)
        if CLASSIFY_MARKER in prompt.system:
            return Completion(json.dumps(self._classify), 10, 5)
        self.act_calls += 1
        return Completion(self._act(self.act_calls), 20, 10)

    async def transcribe(self, request: TranscribeInput) -> str:
        raise LlmFailedError("not available")

    async def describe_image(self, image: ImageInput) -> str:
        return f"A photo named {image.filename}"


async def submit_and_run(
    container: Container,
    owner: UUID,
    raw: str,
    options: RunOptions = DEFAULT_OPTIONS,
) -> UUID:
    email_id = await container.emails.submit(owner, raw, EmailSource.PASTE, options)
    await container.worker.drain()
    return email_id


async def latest_run(container: Container, owner: UUID, email_id: UUID) -> RunRow:
    detail = await container.emails.detail(owner, email_id)
    assert detail.run is not None
    return detail.run


async def draft_of(container: Container, owner: UUID, email_id: UUID) -> DraftRow:
    detail = await container.emails.detail(owner, email_id)
    assert detail.draft is not None
    return detail.draft


def mail(subject: str, body: str, sender: str = "Anna <anna@example.com>") -> str:
    return f"From: {sender}\nSubject: {subject}\n\n{body}\n"
