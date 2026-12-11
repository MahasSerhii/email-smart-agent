import socket

import pytest

from email_agent.utils.host_guard import is_public_host


@pytest.mark.parametrize(
    "host", ["127.0.0.1", "localhost", "10.0.0.5", "192.168.1.1", "169.254.169.254"]
)
def test_private_hosts_are_blocked(host: str) -> None:
    assert not is_public_host(host)


def test_unknown_host_is_blocked() -> None:
    assert not is_public_host("no-such-host.invalid")


def test_public_address_is_allowed() -> None:
    assert is_public_host("8.8.8.8")


def test_mixed_answers_are_blocked(monkeypatch: pytest.MonkeyPatch) -> None:
    answers = [(2, 1, 6, "", ("8.8.8.8", 0)), (2, 1, 6, "", ("10.0.0.1", 0))]
    monkeypatch.setattr(socket, "getaddrinfo", lambda *_args, **_kwargs: answers)
    assert not is_public_host("sneaky.example.com")
