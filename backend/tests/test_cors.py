from email_agent.main import allowed_origins

from .conftest import make_settings


def test_local_web_origin_allows_both_loopback_names_on_the_same_port() -> None:
    settings = make_settings(WEB_ORIGIN="http://127.0.0.1:3010")
    assert allowed_origins(settings) == [
        "http://127.0.0.1:3010",
        "http://localhost:3010",
    ]


def test_localhost_origin_allows_the_loopback_address_too() -> None:
    settings = make_settings(WEB_ORIGIN="http://localhost:3010")
    assert "http://127.0.0.1:3010" in allowed_origins(settings)


def test_production_allows_only_the_configured_origin() -> None:
    settings = make_settings(WEB_ORIGIN="https://app.example.com", NODE_ENV="production")
    assert allowed_origins(settings) == ["https://app.example.com"]


def test_production_does_not_add_loopback_names() -> None:
    settings = make_settings(WEB_ORIGIN="http://localhost:3010", NODE_ENV="production")
    assert allowed_origins(settings) == ["http://localhost:3010"]
