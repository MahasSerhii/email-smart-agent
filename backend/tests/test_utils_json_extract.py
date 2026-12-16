from email_agent.utils.json_extract import extract_json_object


def test_extracts_plain_object() -> None:
    assert extract_json_object('{"a": 1}') == {"a": 1}


def test_extracts_object_inside_prose() -> None:
    assert extract_json_object('Sure! {"a": {"b": "}"}} done') == {"a": {"b": "}"}}


def test_returns_none_without_object() -> None:
    assert extract_json_object("no json here") is None


def test_returns_none_for_unbalanced_object() -> None:
    assert extract_json_object('{"a": 1') is None


def test_returns_none_for_invalid_json() -> None:
    assert extract_json_object("{a: 1}") is None


def test_raw_line_breaks_inside_strings_are_accepted() -> None:
    text = '{"action": "draft", "subject": "Re", "body": "Hello,\n\nBest regards"}'
    assert extract_json_object(text) == {
        "action": "draft",
        "subject": "Re",
        "body": "Hello,\n\nBest regards",
    }
