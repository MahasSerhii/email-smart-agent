from email_agent.models.agent import Classification

CYRILLIC_LANGUAGES = frozenset({"ru", "uk", "bg", "be", "sr", "mk"})
FALLBACK_LATIN_LANGUAGE = "en"
CYRILLIC_RANGE = range(0x0400, 0x0530)
MIN_LETTERS = 12
CYRILLIC_SHARE = 0.3
WRONG_SCRIPT = "is written in a different alphabet than the email"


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


def script_matches(language: str, draft: str) -> bool:
    letters = _letters(draft)
    if len(letters) < MIN_LETTERS:
        return True
    cyrillic = sum(1 for char in letters if ord(char) in CYRILLIC_RANGE)
    is_cyrillic = cyrillic / len(letters) > CYRILLIC_SHARE
    return is_cyrillic == (language in CYRILLIC_LANGUAGES)


def name_fits(language: str, name: str) -> bool:
    letters = _letters(name)
    if not letters:
        return True
    has_cyrillic = any(ord(char) in CYRILLIC_RANGE for char in letters)
    return has_cyrillic == (language in CYRILLIC_LANGUAGES)
