import logging
from dataclasses import dataclass

from email_agent.constants.enums import SettingKey
from email_agent.exceptions import ModelNotAvailableError
from email_agent.models.llm import LlmProvider, ModelChoice
from email_agent.repositories.app_settings import AppSettingsRepository

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ModelOptions:
    chat: str
    vision: str
    available: list[str]
    reachable: bool


class ModelsService:
    def __init__(
        self, provider: LlmProvider, choice: ModelChoice, settings_repo: AppSettingsRepository
    ) -> None:
        self._provider = provider
        self._choice = choice
        self._repo = settings_repo

    async def restore(self) -> None:
        chat = await self._repo.get(SettingKey.CHAT_MODEL)
        vision = await self._repo.get(SettingKey.VISION_MODEL)
        if chat:
            self._choice.chat = chat
        if vision is not None:
            self._choice.vision = vision

    async def options(self) -> ModelOptions:
        try:
            available = await self._provider.list_models()
            reachable = True
        except Exception:
            logger.warning("Could not list the models of the provider", exc_info=True)
            available, reachable = [], False
        return ModelOptions(self._choice.chat, self._choice.vision, available, reachable)

    async def select(self, chat: str, vision: str) -> ModelOptions:
        current = await self.options()
        for name in (chat, vision):
            if name and current.reachable and name not in current.available:
                raise ModelNotAvailableError(name)
        await self._repo.put(SettingKey.CHAT_MODEL, chat)
        await self._repo.put(SettingKey.VISION_MODEL, vision)
        self._choice.chat = chat
        self._choice.vision = vision
        return await self.options()
