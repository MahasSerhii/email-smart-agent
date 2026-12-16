from email_agent.utils.page_redirect import redirect_target

BASE = "https://example.cz/"


def test_meta_refresh_is_followed() -> None:
    html = '<html><head><meta http-equiv="refresh" content="0; url=https://www.example.cz"></head>'
    assert redirect_target(html, BASE) == "https://www.example.cz"


def test_meta_refresh_with_content_first_is_followed() -> None:
    html = '<meta content="0;URL=\'/cs\'" http-equiv="refresh">'
    assert redirect_target(html, BASE) == "https://example.cz/cs"


def test_script_redirect_is_followed() -> None:
    html = "<title>Redirecting</title><script>window.location.href = 'https://www.example.cz';</script>"
    assert redirect_target(html, BASE) == "https://www.example.cz"


def test_replace_call_is_followed() -> None:
    html = '<script>location.replace("https://www.example.cz/")</script>'
    assert redirect_target(html, BASE) == "https://www.example.cz/"


def test_a_real_page_is_not_a_redirect() -> None:
    html = "<p>" + "text " * 1000 + "</p><script>location.href = 'https://x.cz'</script>"
    assert redirect_target(html, BASE) is None


def test_redirect_to_the_same_url_is_ignored() -> None:
    assert redirect_target('<script>location.href = "https://example.cz/"</script>', BASE) is None
