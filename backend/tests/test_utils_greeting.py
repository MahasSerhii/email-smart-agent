from email_agent.models.agent import Observation
from email_agent.utils.greeting import align_greeting, strip_greeting, thread_has_reply

BODY = "Hello Anna,\n\nThe warranty is 24 months.\n\nBest regards"
HISTORY = "Earlier messages.\n- Customer (2026-12-20): Hi\n- Our reply (2026-12-20): Hello, thanks."


def test_a_greeting_line_is_removed() -> None:
    assert strip_greeting(BODY) == "The warranty is 24 months.\n\nBest regards"


def test_greetings_in_other_languages_are_removed() -> None:
    assert strip_greeting("Dobrý den,\n\nZáruka je 24 měsíců.") == "Záruka je 24 měsíců."
    assert strip_greeting("Добрий день, Серж!\n\nГарантія 24 місяці.") == "Гарантія 24 місяці."
    assert strip_greeting("Guten Tag,\n\nDie Garantie beträgt 24 Monate.") == (
        "Die Garantie beträgt 24 Monate."
    )


def test_a_sentence_that_starts_like_a_greeting_stays() -> None:
    body = "Hello again, the warranty is 24 months and the price is 59 EUR for the jacket."
    assert strip_greeting(body) == body


def test_a_body_with_only_a_greeting_stays() -> None:
    assert strip_greeting("Hello,") == "Hello,"


def test_a_thread_with_an_agent_reply_is_detected() -> None:
    assert thread_has_reply([Observation("thread_history", True, HISTORY)])


def test_a_thread_with_only_customer_messages_is_not() -> None:
    history = "Earlier messages.\n- Customer (2026-12-20): Hi"
    assert not thread_has_reply([Observation("thread_history", True, history)])
    assert not thread_has_reply([Observation("other", True, HISTORY)])


def test_a_czech_opener_in_an_english_reply_becomes_english() -> None:
    assert align_greeting("Dobrý den Anna,\n\nBody.", "en") == "Hello Anna,\n\nBody."


def test_an_english_opener_in_a_czech_reply_becomes_czech() -> None:
    assert align_greeting("Hello Anna,\n\nTělo.", "cs") == "Dobrý den Anna,\n\nTělo."


def test_a_matching_opener_or_no_opener_is_left_alone() -> None:
    assert align_greeting("Hello Anna,\n\nBody.", "en") == "Hello Anna,\n\nBody."
    assert align_greeting("Anna Test,\n\nBody.", "en") == "Anna Test,\n\nBody."


def test_other_languages_are_not_touched() -> None:
    assert align_greeting("Dobrý den,\n\nBody.", "uk") == "Dobrý den,\n\nBody."
