from uuid import UUID

from email_agent.database import Database, SqlParam
from email_agent.models.scenario_row import ScenarioRow
from email_agent.models.usage import TotalRow

COLUMNS = """id, owner_id, name, kind, enabled, url, auth_header, auth_secret_enc, categories,
             urgencies, languages, mailbox_id, keyword"""


class ScenariosRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID) -> list[ScenarioRow]:
        return await self._db.fetch(
            ScenarioRow,
            f"SELECT {COLUMNS} FROM api_scenarios WHERE owner_id = %s ORDER BY created_at, id",
            (owner_id,),
        )

    async def find_owned(self, scenario_id: UUID, owner_id: UUID) -> ScenarioRow | None:
        return await self._db.fetch_one(
            ScenarioRow,
            f"SELECT {COLUMNS} FROM api_scenarios WHERE id = %s AND owner_id = %s",
            (scenario_id, owner_id),
        )

    async def count(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM api_scenarios WHERE owner_id = %s",
            (owner_id,),
        )
        return int(row.total) if row else 0

    async def insert(self, scenario: ScenarioRow) -> ScenarioRow:
        row = await self._db.fetch_one(
            ScenarioRow,
            f"""INSERT INTO api_scenarios
                  (owner_id, name, kind, enabled, url, auth_header, auth_secret_enc, categories,
                   urgencies, languages, mailbox_id, keyword)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING {COLUMNS}""",
            tuple(_values(scenario)[1:]),
        )
        if row is None:
            message = "Scenario insert returned no row"
            raise RuntimeError(message)
        return row

    async def update(self, scenario: ScenarioRow) -> ScenarioRow | None:
        return await self._db.fetch_one(
            ScenarioRow,
            f"""UPDATE api_scenarios SET name = %s, kind = %s, enabled = %s, url = %s,
                  auth_header = %s, auth_secret_enc = %s, categories = %s, urgencies = %s,
                  languages = %s, mailbox_id = %s, keyword = %s
                WHERE id = %s AND owner_id = %s RETURNING {COLUMNS}""",
            (*_values(scenario)[2:], scenario.id, scenario.owner_id),
        )

    async def delete(self, scenario_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM api_scenarios WHERE id = %s AND owner_id = %s", (scenario_id, owner_id)
        )
        return deleted > 0


def _values(scenario: ScenarioRow) -> list[SqlParam]:
    return [
        scenario.id,
        scenario.owner_id,
        scenario.name,
        str(scenario.kind),
        scenario.enabled,
        scenario.url,
        scenario.auth_header,
        scenario.auth_secret_enc,
        [str(item) for item in scenario.categories],
        [str(item) for item in scenario.urgencies],
        scenario.languages,
        scenario.mailbox_id,
        scenario.keyword,
    ]
