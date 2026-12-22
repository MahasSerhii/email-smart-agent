from email_agent.utils.quote_match import quotes_reply

REPLY = "Hello,\n\nThank you for your message. We need to check this before we can answer."


def test_a_gmail_quote_of_our_reply_is_recognised() -> None:
    body = "What products?\n\n> Hello,\n>\n> Thank you for your message. We need to check this\n> before we can answer."
    assert quotes_reply(body, REPLY)


def test_a_message_without_the_quote_is_not_a_match() -> None:
    assert not quotes_reply("What products do you have?", REPLY)


def test_a_very_short_reply_never_matches() -> None:
    assert not quotes_reply("Thanks. Ok", "Thanks.")
