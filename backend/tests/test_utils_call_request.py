import pytest

from email_agent.utils.call_request import asks_for_call, has_booked_time


@pytest.mark.parametrize(
    "text",
    [
        "Call about ORD-2002\nCould someone call me about my order? When can you call?",
        "Please give me a call tomorrow.",
        "Can you phone me back?",
        "I would like a callback.",
        "Bitte rufen Sie mich an.",
        "Prosím, zavolejte mi.",
        "Зателефонуйте мені, будь ласка.",
    ],
)
def test_a_request_for_a_call_is_recognised(text: str) -> None:
    assert asks_for_call(text)


@pytest.mark.parametrize(
    "text",
    [
        "My phone arrived with a broken screen.",
        "Where is order ORD-2001?",
        "The call button on the jacket is stuck.",
    ],
)
def test_ordinary_mentions_of_a_phone_are_not_a_call_request(text: str) -> None:
    assert not asks_for_call(text)


def test_only_a_clock_time_counts_as_a_booked_time() -> None:
    assert has_booked_time("I can call you at 10:00.")
    assert not has_booked_time("We will call you later.")
