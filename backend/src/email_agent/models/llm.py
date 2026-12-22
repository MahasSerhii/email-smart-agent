from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class ChatPrompt:
    system: str
    user: str
    json_mode: bool = False


@dataclass(frozen=True)
class Completion:
    text: str
    tokens_in: int
    tokens_out: int


@dataclass(frozen=True)
class MeteredCompletion:
    text: str
    tokens_in: int
    tokens_out: int
    cost_usd: float
    latency_ms: int
    model: str


@dataclass(frozen=True)
class TranscribeInput:
    audio: bytes
    language: str
    filename: str


@dataclass(frozen=True)
class ImageInput:
    data: bytes
    content_type: str
    filename: str


class ModelChoice:
    def __init__(self, chat: str, vision: str) -> None:
        self.chat = chat
        self.vision = vision

    @property
    def vision_or_chat(self) -> str:
        return self.vision or self.chat


class LlmProvider(ABC):
    async def list_models(self) -> list[str]:
        return []

    @abstractmethod
    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion: ...

    @abstractmethod
    async def transcribe(self, request: TranscribeInput) -> str: ...

    @abstractmethod
    async def describe_image(self, image: ImageInput) -> str: ...
