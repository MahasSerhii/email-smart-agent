from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.models.agent import Classification
from email_agent.utils.language_guard import guard_language, name_fits, script_matches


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


def test_script_matches_latin_draft_for_latin_language() -> None:
    assert script_matches("en", "Thank you for your message, we will reply by email.")


def test_script_rejects_cyrillic_draft_for_latin_language() -> None:
    assert not script_matches("en", "Благодарю за интерес к моему портфолио и вашему вопросу.")


def test_script_rejects_latin_draft_for_cyrillic_language() -> None:
    assert not script_matches("uk", "Thank you for your message, we will reply by email.")


def test_script_accepts_cyrillic_draft_for_cyrillic_language() -> None:
    assert script_matches("uk", "Дякуємо за ваше повідомлення, ми відповімо електронною поштою.")


def test_script_ignores_short_drafts() -> None:
    assert script_matches("en", "Серж")


def test_a_cyrillic_name_does_not_fit_a_latin_language() -> None:
    assert not name_fits("en", "Серж Маг")


def test_a_latin_name_fits_a_latin_language() -> None:
    assert name_fits("de", "Klaus Meier")


def test_a_cyrillic_name_fits_a_cyrillic_language() -> None:
    assert name_fits("uk", "Серж Маг")


def test_an_empty_name_fits_any_language() -> None:
    assert name_fits("en", "")
