from uuid import UUID

from email_agent.constants.badge_keys import BadgeKey
from email_agent.repositories.badge_settings import BadgeSettingsRepository


class BadgeSettingsService:
    def __init__(self, badges: BadgeSettingsRepository) -> None:
        self._badges = badges

    async def hidden(self, owner_id: UUID) -> list[BadgeKey]:
        return await self._badges.hidden(owner_id)

    async def set_hidden(self, owner_id: UUID, keys: list[BadgeKey]) -> list[BadgeKey]:
        unique = list(dict.fromkeys(keys))
        await self._badges.replace(owner_id, unique)
        return await self._badges.hidden(owner_id)
