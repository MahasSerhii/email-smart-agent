import re

from email_agent.constants.limits import KEYWORD_MAX_COUNT, KEYWORD_MIN_LENGTH
from email_agent.constants.stopwords import STOPWORDS

WORD = re.compile(r"[a-z0-9]+")
OR_OPERATOR = " | "


def _words(text: str) -> list[str]:
    words = [word for word in WORD.findall(text.lower()) if len(word) >= KEYWORD_MIN_LENGTH]
    return list(dict.fromkeys(words))


def build_keyword_query(text: str) -> str:
    return OR_OPERATOR.join(_words(text)[:KEYWORD_MAX_COUNT])


def keywords_of(text: str) -> list[str]:
    return [word for word in _words(text) if word not in STOPWORDS][:KEYWORD_MAX_COUNT]
