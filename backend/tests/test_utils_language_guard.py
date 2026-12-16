from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.models.agent import Classification
from email_agent.utils.language_guard import guard_language


def _result(language: str) -> Classification:
    return Classification(category=EmailCategory.OTHER, urgency=Urgency.NORMAL, language=language)


def test_latin_body_overrides_a_cyrillic_guess() -> None:
    body = "Please remind me which size I asked about and the status of my order."
    assert guard_language(_result("ru"), body).language == "en"


def test_cyrillic_body_keeps_the_guess() -> None:
    assert (
        guard_language(_result("uk"), "Підкажіть, будь ласка, де моє замовлення?").language == "uk"
    )


def test_short_body_keeps_the_guess() -> None:
    assert guard_language(_result("ru"), "Hi").language == "ru"


def test_latin_languages_are_left_alone() -> None:
    body = "Bitte teilen Sie mir den Status meiner Bestellung mit."
    assert guard_language(_result("de"), body).language == "de"
