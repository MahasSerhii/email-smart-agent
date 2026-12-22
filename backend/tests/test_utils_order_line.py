from email_agent.constants.enums import Locale
from email_agent.models.json_types import JsonObject
from email_agent.utils.grounding import first_name_of
from email_agent.utils.order_line import order_status_line


def test_the_status_comes_from_a_crm_record() -> None:
    order: JsonObject = {"found": True, "orderId": "ORD-2002", "status": "processing"}
    assert order_status_line(Locale.EN, order) == "Your order ORD-2002 is currently processing."


def test_the_status_comes_from_a_data_file_row() -> None:
    order: JsonObject = {"found": True, "orderId": "ORD-2002", "record": {"status": "processing"}}
    assert "processing" in order_status_line(Locale.DE, order)


def test_nothing_is_said_without_a_status() -> None:
    assert order_status_line(Locale.EN, {"found": False, "orderId": "ORD-2002"}) == ""
    assert order_status_line(Locale.EN, {"found": True, "orderId": "ORD-2002"}) == ""


def test_the_first_name_is_taken_from_the_sender() -> None:
    assert first_name_of("Jana Novak <jana@example.com>") == "Jana"
    assert first_name_of("jana@example.com") == ""
