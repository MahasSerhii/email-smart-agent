from email_agent.utils.thread_key import thread_key


def test_the_first_reference_is_the_thread_root() -> None:
    assert thread_key("<c@x>", "<b@x>", "<a@x> <b@x>") == "a@x"


def test_a_reply_without_references_uses_in_reply_to() -> None:
    assert thread_key("<b@x>", "<a@x>", "") == "a@x"


def test_a_first_message_is_its_own_root() -> None:
    assert thread_key("<a@x>", "", "") == "a@x"


def test_no_headers_means_no_key() -> None:
    assert thread_key("", "", "") is None
