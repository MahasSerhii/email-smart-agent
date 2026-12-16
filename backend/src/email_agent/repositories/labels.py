from uuid import UUID

from email_agent.constants.enums import LabelColor
from email_agent.database import Database
from email_agent.models.domain import LabelRow
from email_agent.models.usage import TotalRow

COLUMNS = "id, owner_id, name, color, show_in_sidebar, show_in_list"


class LabelsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID) -> list[LabelRow]:
        return await self._db.fetch(
            LabelRow,
            f"SELECT {COLUMNS} FROM labels WHERE owner_id = %s ORDER BY created_at, id",
            (owner_id,),
        )

    async def find_owned(self, label_id: UUID, owner_id: UUID) -> LabelRow | None:
        return await self._db.fetch_one(
            LabelRow,
            f"SELECT {COLUMNS} FROM labels WHERE id = %s AND owner_id = %s",
            (label_id, owner_id),
        )

    async def count_owned(self, owner_id: UUID, label_ids: list[UUID]) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM labels WHERE owner_id = %s AND id = ANY(%s)",
            (owner_id, label_ids),
        )
        return int(row.total) if row else 0

    async def count(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow, "SELECT COUNT(*)::float AS total FROM labels WHERE owner_id = %s", (owner_id,)
        )
        return int(row.total) if row else 0

    async def insert(
        self,
        owner_id: UUID,
        name: str,
        color: LabelColor,
        show_in_sidebar: bool = True,
        show_in_list: bool = True,
    ) -> LabelRow:
        row = await self._db.fetch_one(
            LabelRow,
            f"""INSERT INTO labels (owner_id, name, color, show_in_sidebar, show_in_list)
                VALUES (%s, %s, %s, %s, %s) RETURNING {COLUMNS}""",
            (owner_id, name, color, show_in_sidebar, show_in_list),
        )
        if row is None:
            message = "Label insert returned no row"
            raise RuntimeError(message)
        return row

    async def update(
        self,
        label_id: UUID,
        owner_id: UUID,
        name: str,
        color: LabelColor,
        show_in_sidebar: bool,
        show_in_list: bool,
    ) -> LabelRow | None:
        return await self._db.fetch_one(
            LabelRow,
            f"""UPDATE labels
                SET name = %s, color = %s, show_in_sidebar = %s, show_in_list = %s
                WHERE id = %s AND owner_id = %s
                RETURNING {COLUMNS}""",
            (name, color, show_in_sidebar, show_in_list, label_id, owner_id),
        )

    async def delete(self, label_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM labels WHERE id = %s AND owner_id = %s", (label_id, owner_id)
        )
        return deleted > 0
