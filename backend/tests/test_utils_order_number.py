from email_agent.utils.order_number import mentions_order_number


def test_an_order_id_is_found() -> None:
    assert mentions_order_number("Where is ORD-2001?")


def test_a_hash_number_is_found() -> None:
    assert mentions_order_number("order #48213 is late")


def test_a_long_plain_number_is_found() -> None:
    assert mentions_order_number("my order 123456 has not arrived")


def test_no_number_is_not_found() -> None:
    assert not mentions_order_number("Hello, where is my order?")


def test_short_numbers_are_not_order_numbers() -> None:
    assert not mentions_order_number("I ordered 2 pairs of size 42")
