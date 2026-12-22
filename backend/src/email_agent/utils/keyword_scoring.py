import math
import re
from dataclasses import dataclass

from email_agent.constants.limits import (
    KEYWORD_ABSENT_WEIGHT,
    KEYWORD_MIN_COVERAGE,
    KEYWORD_MIN_MATCHES,
    KEYWORD_RARE_FREQUENCY,
    KEYWORD_SINGLE_MIN_COVERAGE,
    RETRIEVAL_TERM_MIN_LENGTH,
    RETRIEVAL_TERMS_MAX,
    STEM_LENGTH,
)
from email_agent.constants.stopwords import SHORT_STOPWORDS, STOPWORDS

WORD = re.compile(r"[^\W_]+")


@dataclass(frozen=True)
class KeywordScore:
    coverage: float
    matched: int
    relevant: bool


def stem(word: str) -> str:
    return word[:STEM_LENGTH]


def _words(text: str) -> list[str]:
    return [word for word in WORD.findall(text.lower()) if len(word) >= RETRIEVAL_TERM_MIN_LENGTH]


def query_stems(text: str) -> list[str]:
    words = [word for word in _words(text) if word not in STOPWORDS and word not in SHORT_STOPWORDS]
    return list(dict.fromkeys(stem(word) for word in words))[:RETRIEVAL_TERMS_MAX]


def _stem_set(text: str) -> set[str]:
    return {stem(word) for word in _words(text)}


def score_chunks(chunks: list[str], stems: list[str]) -> list[KeywordScore]:
    if not stems:
        return [KeywordScore(0.0, 0, False) for _ in chunks]
    present = [_stem_set(chunk) for chunk in chunks]
    total = len(chunks)
    frequency = {term: sum(1 for have in present if term in have) for term in stems}
    weight = {
        term: math.log(1 + total / (1 + frequency[term]))
        * (1.0 if frequency[term] else KEYWORD_ABSENT_WEIGHT)
        for term in stems
    }
    full = sum(weight.values())
    needed = min(len(stems), KEYWORD_MIN_MATCHES)
    scores: list[KeywordScore] = []
    for have in present:
        hits = [term for term in stems if term in have]
        coverage = sum(weight[term] for term in hits) / full if full else 0.0
        scores.append(
            KeywordScore(coverage, len(hits), _relevant(hits, coverage, needed, frequency))
        )
    return scores


def _relevant(hits: list[str], coverage: float, needed: int, frequency: dict[str, int]) -> bool:
    if len(hits) >= needed:
        return coverage >= KEYWORD_MIN_COVERAGE
    rare = len(hits) == 1 and frequency[hits[0]] <= KEYWORD_RARE_FREQUENCY
    return rare and coverage >= KEYWORD_SINGLE_MIN_COVERAGE
