from uuid import UUID

from pydantic import BaseModel

from email_agent.constants.badge_keys import BadgeKey
from email_agent.database import Database


class BadgeKeyRow(BaseModel):
    badge_key: BadgeKey


class BadgeSettingsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def hidden(self, owner_id: UUID) -> list[BadgeKey]:
        rows = await self._db.fetch(
            BadgeKeyRow,
            "SELECT badge_key FROM hidden_badges WHERE owner_id = %s ORDER BY badge_key",
            (owner_id,),
        )
        return [row.badge_key for row in rows]

    async def replace(self, owner_id: UUID, keys: list[BadgeKey]) -> None:
        await self._db.execute("DELETE FROM hidden_badges WHERE owner_id = %s", (owner_id,))
        for key in keys:
            await self._db.execute(
                "INSERT INTO hidden_badges (owner_id, badge_key) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                (owner_id, key),
            )
