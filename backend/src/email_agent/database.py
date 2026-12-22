import logging
from collections.abc import Sequence
from datetime import datetime
from uuid import UUID

from psycopg.rows import class_row
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool
from pydantic import BaseModel

logger = logging.getLogger(__name__)

POOL_MIN = 1
POOL_MAX = 10
STATEMENT_TIMEOUT_MS = 30000

type SqlParam = (
    str
    | int
    | float
    | bool
    | bytes
    | datetime
    | UUID
    | Jsonb
    | list[UUID]
    | list[str]
    | list[float]
    | None
)


class Database:
    def __init__(self, url: str) -> None:
        self._pool = AsyncConnectionPool(
            url,
            min_size=POOL_MIN,
            max_size=POOL_MAX,
            open=False,
            kwargs={"autocommit": True, "options": f"-c statement_timeout={STATEMENT_TIMEOUT_MS}"},
        )

    async def open(self) -> None:
        await self._pool.open(wait=True)

    async def close(self) -> None:
        await self._pool.close()

    async def fetch[Row: BaseModel](
        self, model: type[Row], sql: str, params: Sequence[SqlParam] = ()
    ) -> list[Row]:
        async with self._pool.connection() as connection:
            cursor = connection.cursor(row_factory=class_row(model))
            await cursor.execute(sql, params)
            return await cursor.fetchall()

    async def fetch_one[Row: BaseModel](
        self, model: type[Row], sql: str, params: Sequence[SqlParam] = ()
    ) -> Row | None:
        rows = await self.fetch(model, sql, params)
        return rows[0] if rows else None

    async def execute(self, sql: str, params: Sequence[SqlParam] = ()) -> int:
        async with self._pool.connection() as connection:
            cursor = await connection.execute(sql, params)
            return cursor.rowcount

    async def execute_all(self, statements: Sequence[tuple[str, Sequence[SqlParam]]]) -> None:
        async with self._pool.connection() as connection, connection.transaction():
            for sql, params in statements:
                await connection.execute(sql, params)

    async def ping(self) -> bool:
        try:
            await self.execute("SELECT 1")
        except Exception:
            logger.exception("Database ping failed")
            return False
        return True
