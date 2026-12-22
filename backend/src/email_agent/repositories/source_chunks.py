from uuid import UUID

from email_agent.database import Database, SqlParam
from email_agent.models.sources import ChunkRow, PendingChunk, UnindexedSource


class SourceChunksRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def unindexed(self, owner_id: UUID) -> list[UnindexedSource]:
        return await self._db.fetch(
            UnindexedSource,
            """SELECT id, extracted_text AS text, md5(extracted_text) AS hash
               FROM data_sources
               WHERE owner_id = %s AND enabled
                 AND indexed_hash IS DISTINCT FROM md5(extracted_text)""",
            (owner_id,),
        )

    async def replace(self, source_id: UUID, texts: list[str], digest: str) -> None:
        statements: list[tuple[str, tuple[SqlParam, ...]]] = [
            ("DELETE FROM source_chunks WHERE source_id = %s", (source_id,)),
            *[
                (
                    "INSERT INTO source_chunks (source_id, position, text) VALUES (%s, %s, %s)",
                    (source_id, position, text),
                )
                for position, text in enumerate(texts)
            ],
            ("UPDATE data_sources SET indexed_hash = %s WHERE id = %s", (digest, source_id)),
        ]
        await self._db.execute_all(statements)

    async def pending_embeddings(self, owner_id: UUID, model: str) -> list[PendingChunk]:
        return await self._db.fetch(
            PendingChunk,
            """SELECT c.id, c.text FROM source_chunks c JOIN data_sources s ON s.id = c.source_id
               WHERE s.owner_id = %s AND s.enabled
                 AND (c.embedding IS NULL OR c.embedding_model IS DISTINCT FROM %s)
               ORDER BY s.created_at, c.position""",
            (owner_id, model),
        )

    async def set_embeddings(self, model: str, vectors: list[tuple[UUID, list[float]]]) -> None:
        await self._db.execute_all(
            [
                (
                    "UPDATE source_chunks SET embedding = %s::real[], embedding_model = %s WHERE id = %s",
                    (vector, model, chunk_id),
                )
                for chunk_id, vector in vectors
            ]
        )

    async def load(self, owner_id: UUID, model: str) -> list[ChunkRow]:
        return await self._db.fetch(
            ChunkRow,
            """SELECT c.id, c.source_id, s.name, s.kind, c.position, c.text,
                      CASE WHEN c.embedding_model = %s THEN c.embedding END AS embedding
               FROM source_chunks c JOIN data_sources s ON s.id = c.source_id
               WHERE s.owner_id = %s AND s.enabled
               ORDER BY s.created_at, s.id, c.position""",
            (model, owner_id),
        )
