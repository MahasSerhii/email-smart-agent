from email_agent.models.agent import Observation
from email_agent.utils.review_gate import CHECK_FAILED, EMPTY_LOOKUP, NO_DATA, review_reason

FOUND = Observation("lookup_order", True, "{}", grounded=True)
EMPTY = Observation("lookup_order", True, "{}", grounded=True, empty=True)
FAILED = Observation("lookup_order", False, "boom")
SOURCE = Observation("Source: orders", True, "rows", grounded=True)


def test_data_without_problems_may_be_sent() -> None:
    assert review_reason([FOUND], []) is None
    assert review_reason([SOURCE], []) is None


def test_problems_with_the_draft_come_first() -> None:
    assert review_reason([FOUND], ["x"]) == CHECK_FAILED


def test_no_data_needs_a_person() -> None:
    assert review_reason([], []) == NO_DATA
    assert review_reason([EMPTY], []) == NO_DATA


def test_a_lookup_that_found_nothing_needs_a_person_even_if_other_data_exists() -> None:
    assert review_reason([SOURCE, EMPTY], []) == EMPTY_LOOKUP
    assert review_reason([SOURCE, FAILED], []) == EMPTY_LOOKUP
