from email_agent.models.screening import ScreeningRules
from email_agent.utils.screening import clean_domains, clean_keywords, domain_of, screening_reason

SENDER = "Anna <anna@shop.example.com>"


def _reason(rules: ScreeningRules, subject: str = "Hi", body: str = "Hello") -> str | None:
    return screening_reason(rules, SENDER, subject, body)


def test_no_rules_ignore_nothing() -> None:
    assert _reason(ScreeningRules()) is None


def test_domain_of_reads_the_address() -> None:
    assert domain_of(SENDER) == "shop.example.com"
    assert domain_of("not an address") == ""


def test_an_ignored_domain_matches_subdomains() -> None:
    assert _reason(ScreeningRules(ignore_domains=["example.com"])) is not None
    assert _reason(ScreeningRules(ignore_domains=["other.com"])) is None


def test_an_ignored_keyword_is_found_in_subject_or_body() -> None:
    rules = ScreeningRules(ignore_keywords=["delivery"])
    assert _reason(rules, subject="Delivery date") is not None
    assert _reason(rules, body="Where is the DELIVERY?") is not None
    assert _reason(rules, body="Do you have boots?") is None


def test_only_accepted_domains_pass() -> None:
    rules = ScreeningRules(accept_domains=["partner.com"])
    assert _reason(rules) is not None
    assert screening_reason(rules, "Bo <bo@mail.partner.com>", "Hi", "Hello") is None


def test_only_accepted_keywords_pass() -> None:
    rules = ScreeningRules(accept_keywords=["boots", "gloves"])
    assert _reason(rules, body="Price of gloves?") is None
    assert _reason(rules, body="Where is my parcel?") is not None


def test_ignore_wins_over_accept() -> None:
    rules = ScreeningRules(ignore_keywords=["order"], accept_keywords=["boots"])
    assert _reason(rules, body="My boots order") is not None


def test_cleaning_normalizes_and_deduplicates() -> None:
    assert clean_keywords([" Delivery ", "delivery", "", "Big  Order"]) == ["delivery", "big order"]
    assert clean_domains(["https://Example.com/path", "@shop.cz", "www.a.cz", ".b.cz"]) == [
        "example.com",
        "shop.cz",
        "www.a.cz",
        "b.cz",
    ]
