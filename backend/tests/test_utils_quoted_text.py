from email_agent.utils.quoted_text import strip_quoted

RUSSIAN_QUOTE = (
    "Thanks, where is my order?\n\n"
    "чт, 17 дек. 2026 г. в 10:00, Care <developmentapponly@gmail.com>:\n"
    "> Здравствуйте, ваш заказ отправлен.\n"
    "> С уважением"
)


def test_a_russian_gmail_quote_is_cut_off() -> None:
    assert strip_quoted(RUSSIAN_QUOTE) == "Thanks, where is my order?"


def test_an_english_quote_header_is_cut_off() -> None:
    text = "Hello again\n\nOn Thu, 17 Dec 2026 at 10:00, Care wrote:\n> Hi\n"
    assert strip_quoted(text) == "Hello again"


def test_quoted_lines_alone_are_cut_off() -> None:
    assert strip_quoted("Yes, please.\n> older text") == "Yes, please."


def test_an_email_that_is_only_a_quote_is_kept_whole() -> None:
    assert strip_quoted("> only a quote") == "> only a quote"


def test_plain_text_is_unchanged() -> None:
    assert strip_quoted("Where is order ORD-1001?") == "Where is order ORD-1001?"
