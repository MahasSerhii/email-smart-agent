from email_agent.models.agent import Classification

CYRILLIC_LANGUAGES = frozenset({"ru", "uk", "bg", "be", "sr", "mk"})
FALLBACK_LATIN_LANGUAGE = "en"
CYRILLIC_RANGE = range(0x0400, 0x0530)
MIN_LETTERS = 12


def _letters(text: str) -> list[str]:
    return [char for char in text if char.isalpha()]


def guard_language(result: Classification, body: str) -> Classification:
    if result.language not in CYRILLIC_LANGUAGES:
        return result
    letters = _letters(body)
    if len(letters) < MIN_LETTERS:
        return result
    cyrillic = sum(1 for char in letters if ord(char) in CYRILLIC_RANGE)
    if cyrillic > 0:
        return result
    return result.model_copy(update={"language": FALLBACK_LATIN_LANGUAGE})
