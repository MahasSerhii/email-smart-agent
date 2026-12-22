from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.limits import RETRIEVAL_TOP_K
from email_agent.models.sources import ChunkRow, SourceHit
from email_agent.repositories.source_chunks import SourceChunksRepository
from email_agent.services.embedder import Embedder
from email_agent.utils.chunker import chunk_source
from email_agent.utils.keyword_scoring import KeywordScore, query_stems, score_chunks
from email_agent.utils.rrf import fuse
from email_agent.utils.vector_math import cosine

GAP = "\n…\n"
WORDS_MODE = "words"
HYBRID_MODE = "hybrid"


@dataclass(frozen=True)
class Retrieval:
    hits: list[SourceHit]
    mode: str
    passages: int
    best_vector: float
    best_coverage: float


class SourceRetriever:
    def __init__(
        self, chunks: SourceChunksRepository, embedder: Embedder, settings: Settings
    ) -> None:
        self._chunks = chunks
        self._embedder = embedder
        self._min_vector = settings.RETRIEVAL_MIN_VECTOR_SCORE

    async def retrieve(self, owner_id: UUID, query: str) -> Retrieval:
        await self._index(owner_id)
        await self._embed_missing(owner_id)
        rows = await self._chunks.load(owner_id, self._embedder.model)
        if not rows:
            return Retrieval([], WORDS_MODE, 0, 0.0, 0.0)
        words = score_chunks([row.text for row in rows], query_stems(query))
        vectors = await self._vector_scores(rows, query)
        mode = HYBRID_MODE if vectors is not None else WORDS_MODE
        scores = vectors or [0.0] * len(rows)
        picked = self._pick(words, scores, vectors is not None)
        return Retrieval(
            _group(rows, picked),
            mode,
            len(picked),
            max(scores),
            max(item.coverage for item in words),
        )

    async def _index(self, owner_id: UUID) -> None:
        for source in await self._chunks.unindexed(owner_id):
            await self._chunks.replace(source.id, chunk_source(source.text), source.hash)

    async def _embed_missing(self, owner_id: UUID) -> None:
        if not self._embedder.enabled:
            return
        pending = await self._chunks.pending_embeddings(owner_id, self._embedder.model)
        vectors = await self._embedder.embed([item.text for item in pending])
        if vectors is not None:
            await self._chunks.set_embeddings(
                self._embedder.model,
                [(item.id, vector) for item, vector in zip(pending, vectors, strict=True)],
            )

    async def _vector_scores(self, rows: list[ChunkRow], query: str) -> list[float] | None:
        if not any(row.embedding for row in rows):
            return None
        embedded = await self._embedder.embed([query])
        if not embedded:
            return None
        return [cosine(embedded[0], row.embedding) if row.embedding else 0.0 for row in rows]

    def _pick(
        self, words: list[KeywordScore], vectors: list[float], use_vectors: bool
    ) -> list[int]:
        by_words = sorted(
            (index for index, item in enumerate(words) if item.coverage > 0),
            key=lambda index: -words[index].coverage,
        )
        by_meaning = (
            sorted(
                (index for index, value in enumerate(vectors) if value > 0),
                key=lambda index: -vectors[index],
            )
            if use_vectors
            else []
        )
        fused = fuse([by_words, by_meaning])
        relevant = [
            index
            for index in fused
            if words[index].relevant or (use_vectors and vectors[index] >= self._min_vector)
        ]
        return sorted(relevant, key=lambda index: -fused[index])[:RETRIEVAL_TOP_K]


def _group(rows: list[ChunkRow], picked: list[int]) -> list[SourceHit]:
    order: list[UUID] = []
    for index in picked:
        if rows[index].source_id not in order:
            order.append(rows[index].source_id)
    hits: list[SourceHit] = []
    for source_id in order:
        chosen = sorted(
            (rows[index] for index in picked if rows[index].source_id == source_id),
            key=lambda row: row.position,
        )
        hits.append(
            SourceHit(
                id=source_id,
                name=chosen[0].name,
                kind=chosen[0].kind,
                text=GAP.join(row.text for row in chosen),
            )
        )
    return hits
