from dataclasses import dataclass

from email_agent.constants.enums import SettingKey
from email_agent.repositories.app_settings import AppSettingsRepository

DISABLED = "false"
ENABLED = "true"


@dataclass(frozen=True)
class ReplyRules:
    require_data: bool
    holding_reply: bool


class ReplyRulesService:
    def __init__(self, repo: AppSettingsRepository) -> None:
        self._repo = repo

    async def current(self) -> ReplyRules:
        return ReplyRules(
            require_data=await self._repo.get(SettingKey.REQUIRE_DATA) != DISABLED,
            holding_reply=await self._repo.get(SettingKey.HOLDING_REPLY) != DISABLED,
        )

    async def update(self, require_data: bool, holding_reply: bool) -> ReplyRules:
        await self._repo.put(SettingKey.REQUIRE_DATA, ENABLED if require_data else DISABLED)
        await self._repo.put(SettingKey.HOLDING_REPLY, ENABLED if holding_reply else DISABLED)
        return ReplyRules(require_data, holding_reply)
