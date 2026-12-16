from email_agent.utils.url_scheme import with_scheme


def test_a_bare_domain_gets_https() -> None:
    assert with_scheme("evalue.cz") == "https://evalue.cz"
    assert with_scheme("  www.evalue.cz/about ") == "https://www.evalue.cz/about"


def test_a_scheme_is_kept() -> None:
    assert with_scheme("http://evalue.cz") == "http://evalue.cz"
    assert with_scheme("HTTPS://evalue.cz") == "HTTPS://evalue.cz"


def test_a_protocol_relative_url_gets_https() -> None:
    assert with_scheme("//evalue.cz") == "https://evalue.cz"


def test_empty_text_stays_empty() -> None:
    assert with_scheme("   ") == ""
