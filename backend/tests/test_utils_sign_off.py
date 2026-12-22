from email_agent.utils.sign_off import apply_sign_off

BODY = "Hello,\n\nYour order is on its way.\n\nKind regards,\nCustomer Care"


def test_the_generic_sign_off_is_replaced() -> None:
    assert apply_sign_off(BODY, "Northpath Outdoor team").endswith(
        "Kind regards,\nNorthpath Outdoor team"
    )


def test_an_empty_setting_keeps_the_draft() -> None:
    assert apply_sign_off(BODY, "  ") == BODY


def test_a_custom_closing_written_by_the_model_is_kept() -> None:
    body = "Hello,\n\nThanks.\n\nBest,\nAnna from support"
    assert apply_sign_off(body, "Team") == body


def test_other_languages_are_replaced_too() -> None:
    body = "Guten Tag,\n\nDanke.\n\nFreundliche Grüße\nKundenservice"
    assert apply_sign_off(body, "Team Nord").endswith("Freundliche Grüße\nTeam Nord")
