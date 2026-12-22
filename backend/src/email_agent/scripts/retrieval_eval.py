import asyncio
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from email_agent.config import Settings, load_settings
from email_agent.constants.enums import SourceKind
from email_agent.container import build_container
from email_agent.models.json_types import JsonObject
from email_agent.repositories.source_chunks import SourceChunksRepository
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.embedder import Embedder
from email_agent.services.source_retriever import SourceRetriever

GOLDEN = Path("eval", "retrieval", "golden.json")
PERCENT = 100


@dataclass(frozen=True)
class Outcome:
    question: str
    language: str
    answerable: bool
    found: bool
    correct: bool
    vector: float
    coverage: float


@dataclass(frozen=True)
class RetrievalReport:
    mode: str
    recall: float
    false_answers: float
    outcomes: list[Outcome]

    @property
    def answerable_floor(self) -> float:
        values = [item.vector for item in self.outcomes if item.answerable]
        return min(values) if values else 0.0

    @property
    def unanswerable_ceiling(self) -> float:
        values = [item.vector for item in self.outcomes if not item.answerable]
        return max(values) if values else 0.0


def load_golden(root: str = ".") -> JsonObject:
    loaded: JsonObject = json.loads(Path(root, GOLDEN).read_text(encoding="utf-8"))
    return loaded


async def evaluate_retrieval(
    settings: Settings, embedder: Embedder | None = None, root: str = "."
) -> RetrievalReport:
    container = build_container(settings)
    await container.db.open()
    owner = uuid4()
    golden = load_golden(root)
    sources = golden["sources"]
    questions = golden["questions"]
    assert isinstance(sources, list)
    assert isinstance(questions, list)
    repository = SourcesRepository(container.db)
    used = embedder or Embedder(settings)
    retriever = SourceRetriever(SourceChunksRepository(container.db), used, settings)
    try:
        for source in sources:
            assert isinstance(source, dict)
            text = str(source["text"])
            await repository.insert(
                owner,
                str(source["name"]),
                "golden",
                "text/plain",
                SourceKind.DOCUMENT,
                len(text),
                text,
            )
        outcomes: list[Outcome] = []
        mode = ""
        for question in questions:
            assert isinstance(question, dict)
            found = await retriever.retrieve(owner, str(question["question"]))
            mode = found.mode
            joined = " ".join(hit.text for hit in found.hits)
            evidence = str(question["evidence"])
            outcomes.append(
                Outcome(
                    str(question["question"]),
                    str(question["language"]),
                    bool(question["answerable"]),
                    bool(found.hits),
                    bool(evidence) and evidence in joined,
                    found.best_vector,
                    found.best_coverage,
                )
            )
    finally:
        await container.db.execute("DELETE FROM data_sources WHERE owner_id = %s", (owner,))
        await container.db.close()
    answerable = [item for item in outcomes if item.answerable]
    unanswerable = [item for item in outcomes if not item.answerable]
    return RetrievalReport(
        mode,
        sum(item.correct for item in answerable) / len(answerable),
        sum(item.found for item in unanswerable) / len(unanswerable),
        outcomes,
    )


def render(report: RetrievalReport, settings: Settings) -> str:
    lines = [
        f"retrieval mode            {report.mode} (embedding model: {settings.EMBEDDING_MODEL or 'none'})",
        f"recall (answerable)       {round(report.recall * PERCENT)}%",
        f"false answers (off-topic) {round(report.false_answers * PERCENT)}%",
    ]
    if report.mode == "hybrid":
        floor = report.answerable_floor
        ceiling = report.unanswerable_ceiling
        lines += [
            f"lowest answerable score   {floor:.2f}",
            f"highest off-topic score   {ceiling:.2f}",
            f"configured minimum        {settings.RETRIEVAL_MIN_VECTOR_SCORE:.2f}",
            (
                f"margin {floor - ceiling:.2f}: suggested RETRIEVAL_MIN_VECTOR_SCORE {(floor + ceiling) / 2:.2f}"
                if floor > ceiling
                else f"WARNING: scores overlap ({ceiling:.2f} off-topic vs {floor:.2f} answerable), the vector gate alone cannot separate them"
            ),
        ]
    for item in report.outcomes:
        wrong = (item.answerable and not item.correct) or (not item.answerable and item.found)
        if wrong:
            lines.append(
                f"FAIL [{item.language}] {item.question} (vector {item.vector:.2f}, words {item.coverage:.2f})"
            )
    return "\n".join(lines)


async def run() -> None:
    settings = load_settings()
    report = await evaluate_retrieval(settings)
    sys.stdout.write(render(report, settings) + "\n")


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
