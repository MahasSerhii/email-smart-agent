from uuid import UUID

from email_agent.constants.enums import SourceKind
from email_agent.container import Container
from email_agent.repositories.source_chunks import SourceChunksRepository
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.embedder import Embedder
from email_agent.services.source_retriever import HYBRID_MODE, WORDS_MODE, SourceRetriever
from tests.conftest import make_settings

FILLER = "\n\n".join(
    f"General paragraph number {index} about daily office life." * 6 for index in range(30)
)
PAGE = f"Welcome to the site.\n\n{FILLER}\n\nProjects: firealarm.cz mobile app, front-end developer role.\n\n{FILLER}\n\nPrice list is available on request."


class TopicEmbedder(Embedder):
    def __init__(self, *, fail: bool = False) -> None:
        super().__init__(make_settings())
        self.fail = fail

    @property
    def enabled(self) -> bool:
        return True

    @property
    def model(self) -> str:
        return "topic-model"

    async def embed(self, texts: list[str]) -> list[list[float]] | None:
        if self.fail:
            return None
        return [self._vector(text.lower()) for text in texts]

    @staticmethod
    def _vector(text: str) -> list[float]:
        if any(word in text for word in ("mobile", "projekt", "firealarm")):
            return [1.0, 0.0, 0.0]
        if "hosting" in text:
            return [0.0, 1.0, 0.0]
        return [0.0, 0.0, 0.0]


async def _add(container: Container, owner: UUID, name: str, text: str) -> UUID:
    row = await SourcesRepository(container.db).insert(
        owner, name, name, "text/plain", SourceKind.DOCUMENT, len(text), text
    )
    return row.id


def _retriever(container: Container, embedder: Embedder) -> SourceRetriever:
    return SourceRetriever(SourceChunksRepository(container.db), embedder, container.settings)


async def test_two_words_far_apart_in_a_long_page_are_not_data(
    container: Container, owner: UUID
) -> None:
    await _add(container, owner, "Site", PAGE)
    found = await _retriever(container, Embedder(make_settings())).retrieve(
        owner, "Welcome, what is the price?"
    )
    assert found.hits == []
    assert found.mode == WORDS_MODE


async def test_the_matching_passage_is_found_in_a_long_page(
    container: Container, owner: UUID
) -> None:
    await _add(container, owner, "Site", PAGE)
    found = await _retriever(container, Embedder(make_settings())).retrieve(
        owner, "Which projects did you build as front-end developer?"
    )
    assert [hit.name for hit in found.hits] == ["Site"]
    assert "firealarm.cz" in found.hits[0].text
    assert len(found.hits[0].text) < len(PAGE) / 3


async def test_a_question_in_another_language_is_found_by_meaning(
    container: Container, owner: UUID
) -> None:
    await _add(container, owner, "Site", PAGE)
    found = await _retriever(container, TopicEmbedder()).retrieve(
        owner, "Na jakých projektech jste pracoval?"
    )
    assert found.mode == HYBRID_MODE
    assert "firealarm.cz" in found.hits[0].text


async def test_an_unrelated_question_finds_nothing_even_with_meaning_search(
    container: Container, owner: UUID
) -> None:
    await _add(container, owner, "Site", PAGE)
    found = await _retriever(container, TopicEmbedder()).retrieve(
        owner, "Do you audit Rust blockchain contracts?"
    )
    assert found.hits == []


async def test_a_failing_embedding_model_falls_back_to_words(
    container: Container, owner: UUID
) -> None:
    await _add(container, owner, "Site", PAGE)
    found = await _retriever(container, TopicEmbedder(fail=True)).retrieve(
        owner, "Which projects did you build as front-end developer?"
    )
    assert found.mode == WORDS_MODE
    assert "firealarm.cz" in found.hits[0].text


async def test_an_edited_source_is_indexed_again(container: Container, owner: UUID) -> None:
    source_id = await _add(container, owner, "Notes", "Old text about jackets and sizes.")
    retriever = _retriever(container, Embedder(make_settings()))
    assert (await retriever.retrieve(owner, "jackets sizes")).hits
    await SourcesRepository(container.db).update(
        source_id, owner, "Notes", "New text about boots and laces."
    )
    assert not (await retriever.retrieve(owner, "jackets sizes")).hits
    assert (await retriever.retrieve(owner, "boots laces")).hits


async def test_a_disabled_source_is_not_searched(container: Container, owner: UUID) -> None:
    source_id = await _add(container, owner, "Notes", "Text about jackets and sizes.")
    await SourcesRepository(container.db).set_enabled(source_id, owner, False)
    found = await _retriever(container, Embedder(make_settings())).retrieve(owner, "jackets sizes")
    assert found.hits == []
