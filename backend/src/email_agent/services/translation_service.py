from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import Locale
from email_agent.constants.limits import MILLISECONDS_PER_SECOND
from email_agent.constants.prompts import LANGUAGE_NAMES, TRANSLATE_SYSTEM
from email_agent.exceptions import EmailNotFoundError
from email_agent.models.domain import TranslationRow
from email_agent.models.llm import ChatPrompt
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.translations import TranslationsRepository
from email_agent.services.llm_service import LlmService
from email_agent.utils.pii_masker import mask_pii


def split_translation(text: str, fallback_subject: str) -> tuple[str, str]:
    head, separator, rest = text.strip().partition("\n")
    if not separator:
        return fallback_subject, head.strip()
    return head.strip(), rest.strip()


class TranslationService:
    def __init__(
        self,
        emails: EmailsRepository,
        translations: TranslationsRepository,
        llm: LlmService,
        settings: Settings,
    ) -> None:
        self._emails = emails
        self._translations = translations
        self._llm = llm
        self._settings = settings

    async def translate(self, owner_id: UUID, email_id: UUID, language: Locale) -> TranslationRow:
        email = await self._emails.find_owned(email_id, owner_id)
        if email is None:
            raise EmailNotFoundError(str(email_id))
        cached = await self._translations.find(email_id, language)
        if cached is not None:
            return cached
        subject = self._mask(email.subject)
        body = self._mask(email.body)
        prompt = ChatPrompt(
            system=TRANSLATE_SYSTEM,
            user=f"Target language: {LANGUAGE_NAMES[language]}\n\n<email>\n{subject}\n\n{body}\n</email>",
        )
        timeout = self._settings.AGENT_STEP_TIMEOUT_MS / MILLISECONDS_PER_SECOND
        completion = await self._llm.complete(prompt, timeout)
        translated_subject, translated_body = split_translation(completion.text, subject)
        row = TranslationRow(language=language, subject=translated_subject, body=translated_body)
        await self._translations.save(email_id, row)
        return row

    def _mask(self, text: str) -> str:
        return mask_pii(text).text if self._settings.PII_MASKING_ENABLED else text
