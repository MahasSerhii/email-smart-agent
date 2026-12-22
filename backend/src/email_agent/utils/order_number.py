import re

ORDER_NUMBER = re.compile(r"\b[A-Za-z]{2,}[-#]?\d{3,}\b|#\s?\d{3,}|\b\d{5,}\b")


def mentions_order_number(text: str) -> bool:
    return ORDER_NUMBER.search(text) is not None
