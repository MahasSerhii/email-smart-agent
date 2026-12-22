from email_agent.utils.vague_promise import soften_promises


def test_a_vague_contact_promise_becomes_a_reply_by_email() -> None:
    text = "A member of our team will be in touch shortly."
    assert soften_promises(text) == "A member of our team will reply by email."


def test_other_wordings_are_softened_too() -> None:
    assert soften_promises("We will contact you soon.") == "We will reply by email."
    assert soften_promises("Someone will be in touch with you very soon!") == (
        "Someone will reply by email!"
    )


def test_normal_sentences_are_left_alone() -> None:
    text = "Your order ORD-2001 has shipped."
    assert soften_promises(text) == text
