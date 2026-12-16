from pydantic import BaseModel

from email_agent.constants.enums import SettingKey
from email_agent.database import Database


class SettingRow(BaseModel):
    value: str


class AppSettingsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def get(self, key: SettingKey) -> str | None:
        row = await self._db.fetch_one(
            SettingRow, "SELECT value FROM app_settings WHERE key = %s", (key,)
        )
        return None if row is None else row.value

    async def put(self, key: SettingKey, value: str) -> None:
        await self._db.execute(
            """INSERT INTO app_settings (key, value) VALUES (%s, %s)
               ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value""",
            (key, value),
        )
