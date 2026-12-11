from email_agent.container import Container


async def test_search_finds_warranty_article(container: Container) -> None:
    hits = await container.kb.search("How long is the warranty on boots?")
    assert hits[0].slug == "warranty"
    assert hits[0].snippet


async def test_search_without_usable_words_returns_nothing(container: Container) -> None:
    assert await container.kb.search("?? !!") == []


async def test_loading_twice_does_not_duplicate(container: Container) -> None:
    assert await container.kb.load() == 7
    slugs = [hit.slug for hit in await container.kb.search("shipping delivery")]
    assert len(set(slugs)) == len(slugs)
