from email_agent.utils.url_template import fill_url, host_of, is_valid_url


def test_placeholders_are_url_encoded() -> None:
    url = fill_url(
        "https://api.example.com/orders?q={subject}&from={sender}",
        {"subject": "Where is it? & more", "sender": "a b@x.cz"},
    )
    assert (
        url == "https://api.example.com/orders?q=Where%20is%20it%3F%20%26%20more&from=a%20b%40x.cz"
    )


def test_unknown_placeholder_is_left_alone() -> None:
    assert fill_url("https://x.io/{other}", {}) == "https://x.io/{other}"


def test_only_http_and_https_without_credentials() -> None:
    assert is_valid_url("https://api.example.com/x")
    assert is_valid_url("http://localhost:4100/orders")
    assert not is_valid_url("file:///etc/passwd")
    assert not is_valid_url("ftp://example.com")
    assert not is_valid_url("https://user:pw@example.com")
    assert not is_valid_url("not a url")


def test_host_of() -> None:
    assert host_of("https://api.example.com:8443/x") == "api.example.com"
