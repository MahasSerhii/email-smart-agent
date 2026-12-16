from uuid import UUID

from email_agent.utils.template_refs import (
    clean_triggers,
    matches_triggers,
    resolve_references,
)

PRICE = UUID("0b88594d-6b96-454e-8eab-4b0f2c7a1c11")
STOCK = UUID("0b88594d-6b96-454e-8eab-4b0f2c7a1c12")
FORMAL = UUID("0b88594d-6b96-454e-8eab-4b0f2c7a1c13")
SOURCES = {"Price list": PRICE, "Price": STOCK}
TONES = {"Formal": FORMAL}


def test_references_are_found_and_markers_removed() -> None:
    found = resolve_references("Use //Price list in ##formal tone", SOURCES, TONES)
    assert found.source_ids == [PRICE]
    assert found.tone_id == FORMAL
    assert found.text == "Use Price list in formal tone"


def test_the_longest_name_wins_and_repeats_count_once() -> None:
    found = resolve_references("//Price list and //price list, then //Price.", SOURCES, TONES)
    assert found.source_ids == [PRICE, STOCK]


def test_unknown_names_and_links_stay_as_they_are() -> None:
    found = resolve_references("See https://example.com and //Nothing ##Rude", SOURCES, TONES)
    assert found.source_ids == []
    assert found.tone_id is None
    assert found.text == "See https://example.com and //Nothing ##Rude"


def test_a_name_must_end_at_a_word_boundary() -> None:
    assert resolve_references("//Pricelists", {"Price": PRICE}, {}).source_ids == []


def test_triggers_match_any_word_ignoring_case() -> None:
    assert matches_triggers(["jacket", "Store"], "Is the STORE open?")
    assert not matches_triggers(["jacket"], "Hello")
    assert not matches_triggers([" "], "Hello")
    assert not matches_triggers([], "Hello")


def test_triggers_are_trimmed_and_deduplicated() -> None:
    assert clean_triggers([" jacket ", "", "jacket", "store"]) == ["jacket", "store"]
