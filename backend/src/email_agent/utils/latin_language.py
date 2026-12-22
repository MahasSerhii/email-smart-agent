import re

WORD = re.compile(r"[^\W\d_]+")
MIN_HITS = 3
DOMINANCE = 1.5
MARKERS: dict[str, frozenset[str]] = {
    "en": frozenset(
        [
            "the",
            "and",
            "you",
            "your",
            "with",
            "for",
            "can",
            "are",
            "this",
            "that",
            "have",
            "will",
            "would",
            "would",
            "our",
            "from",
            "about",
            "please",
            "thank",
            "thanks",
            "hello",
            "best",
            "regards",
            "happy",
        ]
    ),
    "cs": frozenset(
        [
            "jsem",
            "jste",
            "pro",
            "na",
            "že",
            "který",
            "která",
            "které",
            "děkuji",
            "dobrý",
            "den",
            "vaše",
            "vaši",
            "můžete",
            "jako",
            "nebo",
            "také",
            "byl",
            "mám",
            "máte",
            "pokud",
            "neváhejte",
            "pozdravem",
            "zprávu",
            "otázku",
        ]
    ),
    "de": frozenset(
        [
            "der",
            "die",
            "das",
            "und",
            "ich",
            "sie",
            "nicht",
            "ist",
            "für",
            "mit",
            "wir",
            "ein",
            "eine",
            "danke",
            "guten",
            "hallo",
            "gerne",
            "freundlichen",
            "grüßen",
            "ihre",
            "ihnen",
            "können",
            "haben",
        ]
    ),
    "pl": frozenset(
        [
            "nie",
            "jest",
            "się",
            "dla",
            "jak",
            "oraz",
            "czy",
            "jestem",
            "moim",
            "moje",
            "więc",
            "chętnie",
            "dzień",
            "dobry",
            "pozdrawiam",
            "poważaniem",
            "pytania",
            "jeśli",
            "mogę",
            "żadnych",
            "zapytałeś",
            "tematyką",
            "doświadczenie",
        ]
    ),
}
WRONG_LANGUAGE = "is written in another language than the email"


def detect_latin_language(text: str) -> str | None:
    words = [word.lower() for word in WORD.findall(text)]
    scores = {
        name: sum(1 for word in words if word in markers) for name, markers in MARKERS.items()
    }
    ranked = sorted(scores.items(), key=lambda item: -item[1])
    best, second = ranked[0], ranked[1]
    if best[1] < MIN_HITS or best[1] < second[1] * DOMINANCE:
        return None
    return best[0]


def language_matches(language: str, draft: str) -> bool:
    detected = detect_latin_language(draft)
    return detected is None or language not in MARKERS or detected == language
