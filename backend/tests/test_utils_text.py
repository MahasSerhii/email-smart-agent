from email_agent.utils.text_util import collapse_whitespace, truncate


def test_truncate_keeps_short_text() -> None:
    assert truncate("short", 10) == "short"


def test_truncate_cuts_with_ellipsis() -> None:
    result = truncate("abcdefghij", 5)
    assert result == "abcd…"
    assert len(result) == 5


def test_collapse_whitespace() -> None:
    assert collapse_whitespace("  a \n b\t c ") == "a b c"
