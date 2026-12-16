from email_agent.utils.keyword_query import build_keyword_query, keywords_of


def test_builds_or_query_from_words() -> None:
    assert build_keyword_query("Warranty on work boots") == "warranty | work | boots"


def test_drops_short_words_and_duplicates() -> None:
    assert build_keyword_query("is it ok? boots boots") == "boots"


def test_ignores_non_ascii_words() -> None:
    assert build_keyword_query("Garantie Stiefel für boots") == "garantie | stiefel | boots"


def test_limits_word_count() -> None:
    text = " ".join(f"word{index}" for index in range(30))
    assert len(build_keyword_query(text).split(" | ")) == 12


def test_empty_when_no_usable_words() -> None:
    assert build_keyword_query("?? !!") == ""


def test_keywords_drop_greetings_and_filler_words() -> None:
    assert keywords_of("Hello, please tell me about the banana") == ["banana"]


def test_only_filler_gives_no_keywords() -> None:
    assert keywords_of("Hello, please tell me about this. Thanks") == []


def test_keywords_keep_the_order_and_limit() -> None:
    text = " ".join(f"word{index}" for index in range(30))
    assert keywords_of(text) == [f"word{index}" for index in range(12)]
