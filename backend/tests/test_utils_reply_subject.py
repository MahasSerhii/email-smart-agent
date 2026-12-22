from email_agent.utils.reply_subject import reply_subject


def test_a_new_subject_gets_a_prefix() -> None:
    assert reply_subject("QA v2 someone elses order", 200) == "Re: QA v2 someone elses order"


def test_an_answered_subject_is_kept() -> None:
    assert reply_subject("Re: Order", 200) == "Re: Order"
    assert reply_subject("AW: Bestellung", 200) == "AW: Bestellung"


def test_whitespace_is_collapsed_and_the_length_capped() -> None:
    assert reply_subject("  Hello \n world ", 200) == "Re: Hello world"
    assert len(reply_subject("x" * 500, 50)) == 50
