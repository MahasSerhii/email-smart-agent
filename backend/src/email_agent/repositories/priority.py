from datetime import datetime
from uuid import UUID

from email_agent.constants.enums import LabelColor, PriorityRuleKind
from email_agent.database import Database
from email_agent.models.priority import PriorityLevelRow, PriorityRuleRow
from email_agent.models.usage import TotalRow

RULE_COLUMNS = "id, owner_id, kind, name, score, keywords, enabled"
LEVEL_COLUMNS = "id, owner_id, name, color, min_score"
DAY = "date_trunc('day', %s::timestamptz)"


class PriorityRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def claim_seed(self, owner_id: UUID) -> bool:
        inserted = await self._db.execute(
            "INSERT INTO priority_seeded (owner_id) VALUES (%s) ON CONFLICT DO NOTHING", (owner_id,)
        )
        return inserted > 0

    async def list_rules(self, owner_id: UUID) -> list[PriorityRuleRow]:
        return await self._db.fetch(
            PriorityRuleRow,
            f"SELECT {RULE_COLUMNS} FROM priority_rules WHERE owner_id = %s ORDER BY created_at, id",
            (owner_id,),
        )

    async def count_rules(self, owner_id: UUID) -> int:
        return await self._count("priority_rules", owner_id)

    async def find_rule(self, rule_id: UUID, owner_id: UUID) -> PriorityRuleRow | None:
        return await self._db.fetch_one(
            PriorityRuleRow,
            f"SELECT {RULE_COLUMNS} FROM priority_rules WHERE id = %s AND owner_id = %s",
            (rule_id, owner_id),
        )

    async def insert_rule(
        self,
        owner_id: UUID,
        kind: PriorityRuleKind,
        name: str,
        score: int,
        keywords: list[str],
        enabled: bool,
    ) -> PriorityRuleRow:
        row = await self._db.fetch_one(
            PriorityRuleRow,
            f"""INSERT INTO priority_rules (owner_id, kind, name, score, keywords, enabled)
                VALUES (%s, %s, %s, %s, %s, %s) RETURNING {RULE_COLUMNS}""",
            (owner_id, kind, name, score, keywords, enabled),
        )
        if row is None:
            message = "Priority rule insert returned no row"
            raise RuntimeError(message)
        return row

    async def update_rule(self, rule: PriorityRuleRow) -> PriorityRuleRow | None:
        return await self._db.fetch_one(
            PriorityRuleRow,
            f"""UPDATE priority_rules SET kind = %s, name = %s, score = %s, keywords = %s,
                enabled = %s WHERE id = %s AND owner_id = %s RETURNING {RULE_COLUMNS}""",
            (
                rule.kind,
                rule.name,
                rule.score,
                rule.keywords,
                rule.enabled,
                rule.id,
                rule.owner_id,
            ),
        )

    async def delete_rule(self, rule_id: UUID, owner_id: UUID) -> bool:
        return await self._delete("priority_rules", rule_id, owner_id)

    async def list_levels(self, owner_id: UUID) -> list[PriorityLevelRow]:
        return await self._db.fetch(
            PriorityLevelRow,
            f"""SELECT {LEVEL_COLUMNS} FROM priority_levels WHERE owner_id = %s
                ORDER BY min_score, id""",
            (owner_id,),
        )

    async def count_levels(self, owner_id: UUID) -> int:
        return await self._count("priority_levels", owner_id)

    async def find_level(self, level_id: UUID, owner_id: UUID) -> PriorityLevelRow | None:
        return await self._db.fetch_one(
            PriorityLevelRow,
            f"SELECT {LEVEL_COLUMNS} FROM priority_levels WHERE id = %s AND owner_id = %s",
            (level_id, owner_id),
        )

    async def insert_level(
        self, owner_id: UUID, name: str, color: LabelColor, min_score: int
    ) -> PriorityLevelRow:
        row = await self._db.fetch_one(
            PriorityLevelRow,
            f"""INSERT INTO priority_levels (owner_id, name, color, min_score)
                VALUES (%s, %s, %s, %s) RETURNING {LEVEL_COLUMNS}""",
            (owner_id, name, color, min_score),
        )
        if row is None:
            message = "Priority level insert returned no row"
            raise RuntimeError(message)
        return row

    async def update_level(self, level: PriorityLevelRow) -> PriorityLevelRow | None:
        return await self._db.fetch_one(
            PriorityLevelRow,
            f"""UPDATE priority_levels SET name = %s, color = %s, min_score = %s
                WHERE id = %s AND owner_id = %s RETURNING {LEVEL_COLUMNS}""",
            (level.name, level.color, level.min_score, level.id, level.owner_id),
        )

    async def delete_level(self, level_id: UUID, owner_id: UUID) -> bool:
        return await self._delete("priority_levels", level_id, owner_id)

    async def sender_rank_today(self, owner_id: UUID, sender: str, received_at: datetime) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            f"""SELECT COUNT(*)::float AS total FROM emails
                WHERE owner_id = %s AND from_address = %s AND trashed_at IS NULL
                  AND received_at >= {DAY} AND received_at < {DAY} + interval '1 day'
                  AND received_at <= %s""",
            (owner_id, sender, received_at, received_at, received_at),
        )
        return max(1, int(row.total)) if row else 1

    async def _count(self, table: str, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            f"SELECT COUNT(*)::float AS total FROM {table} WHERE owner_id = %s",
            (owner_id,),
        )
        return int(row.total) if row else 0

    async def _delete(self, table: str, row_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            f"DELETE FROM {table} WHERE id = %s AND owner_id = %s", (row_id, owner_id)
        )
        return deleted > 0
