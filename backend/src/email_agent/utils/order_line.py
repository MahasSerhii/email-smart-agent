from email_agent.constants.enums import Locale
from email_agent.constants.holding_replies import ORDER_LINES
from email_agent.models.json_types import JsonObject


def _text(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def order_status_line(locale: Locale, order: JsonObject) -> str:
    if order.get("found") is not True:
        return ""
    record = order.get("record")
    status = _text(order.get("status")) or (
        _text(record.get("status")) if isinstance(record, dict) else ""
    )
    order_id = _text(order.get("orderId"))
    if not status or not order_id:
        return ""
    return ORDER_LINES[locale].format(order_id, status)
