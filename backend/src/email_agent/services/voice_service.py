from email_agent.config import Settings
from email_agent.constants.enums import Locale
from email_agent.exceptions import AudioInvalidError, FieldError, ValidationFailedError
from email_agent.models.llm import TranscribeInput
from email_agent.services.llm_service import LlmService

AUDIO_MIME_PREFIX = "audio/"
LANGUAGE_FIELD = "language"
DEFAULT_FILENAME = "audio"


class VoiceService:
    def __init__(self, llm: LlmService, settings: Settings) -> None:
        self._llm = llm
        self._settings = settings

    async def transcribe(
        self, content_type: str, language: str, audio: bytes, filename: str | None
    ) -> str:
        if not content_type.startswith(AUDIO_MIME_PREFIX):
            raise AudioInvalidError("Only audio files are accepted")
        if language not in {item.value for item in Locale}:
            raise ValidationFailedError([FieldError(LANGUAGE_FIELD, "validation.required")])
        if not audio or len(audio) > self._settings.AUDIO_MAX_BYTES:
            raise AudioInvalidError("Audio is empty or too large")
        return await self._llm.transcribe(
            TranscribeInput(audio, language, filename or DEFAULT_FILENAME)
        )
