from collections.abc import Sequence
from uuid import UUID

from email_agent.constants.enums import SettingKey
from email_agent.database import Database, SqlParam

OWNER_TABLES = (
    "outbox",
    "emails",
    "labels",
    "reply_templates",
    "api_scenarios",
    "priority_rules",
    "priority_levels",
    "priority_seeded",
    "seeded_owners",
    "data_sources",
    "hidden_badges",
)
RESET_SETTINGS = (
    SettingKey.AUTO_REPLY,
    SettingKey.REQUIRE_DATA,
    SettingKey.HOLDING_REPLY,
    SettingKey.AGENT_POLICY,
)


class ResetRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def wipe(self, owner_id: UUID) -> None:
        statements: list[tuple[str, Sequence[SqlParam]]] = [
            (f"DELETE FROM {table} WHERE owner_id = %s", (owner_id,)) for table in OWNER_TABLES
        ]
        statements.append(("DELETE FROM llm_usage", ()))
        statements.append(
            (
                "DELETE FROM app_settings WHERE key = ANY(%s)",
                ([str(key) for key in RESET_SETTINGS],),
            )
        )
        await self._db.execute_all(statements)
