from email_agent.utils.latin_language import detect_latin_language, language_matches

ENGLISH = "Thank you for your question. I can build a mobile app for you and your team."
CZECH = "Děkuji za vaši zprávu. Můžete si stáhnout můj profil, pokud máte zájem a nebo otázku."
GERMAN = "Danke für Ihre Nachricht. Ich kann Ihnen mit der App und der Website gerne helfen."


def test_each_language_is_detected() -> None:
    assert detect_latin_language(ENGLISH) == "en"
    assert detect_latin_language(CZECH) == "cs"
    assert detect_latin_language(GERMAN) == "de"


def test_a_short_or_unclear_text_is_not_detected() -> None:
    assert detect_latin_language("Hello Anna") is None
    assert detect_latin_language("") is None


def test_a_draft_in_another_latin_language_does_not_match() -> None:
    assert not language_matches("en", CZECH)
    assert language_matches("en", ENGLISH)
    assert language_matches("cs", CZECH)


def test_a_mixed_draft_with_a_foreign_greeting_still_matches() -> None:
    assert language_matches("en", f"Dobrý den Anna, {ENGLISH}")


def test_other_languages_are_never_rejected() -> None:
    assert language_matches("uk", CZECH)


def test_a_polish_draft_is_not_accepted_for_an_english_email() -> None:
    draft = (
        "Dobry dzień Anna, jestem zaangażowany w Full-Stack, ale nie mam żadnych projektów. "
        "Jeśli masz pytania, chętnie odpowiem. Z poważaniem"
    )
    assert detect_latin_language(draft) == "pl"
    assert not language_matches("en", draft)
    assert language_matches("pl", draft)
