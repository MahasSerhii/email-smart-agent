import re

from email_agent.constants.limits import KEYWORD_MAX_COUNT, KEYWORD_MIN_LENGTH

WORD = re.compile(r"[a-z0-9]+")
OR_OPERATOR = " | "


def build_keyword_query(text: str) -> str:
    words = [word for word in WORD.findall(text.lower()) if len(word) >= KEYWORD_MIN_LENGTH]
    unique = list(dict.fromkeys(words))
    return OR_OPERATOR.join(unique[:KEYWORD_MAX_COUNT])
