import re

from email_agent.constants.limits import SCREENING_ITEM_MAX_LENGTH, SCREENING_MAX_ITEMS
from email_agent.models.screening import ScreeningRules

ADDRESS = re.compile(r"[\w.+-]+@([\w.-]+)")
DOMAIN_PREFIX = re.compile(r"^(?:https?://)?(?:[^@/]*@)?")


def clean_keywords(values: list[str]) -> list[str]:
    cleaned = (" ".join(value.lower().split()) for value in values)
    unique = dict.fromkeys(item[:SCREENING_ITEM_MAX_LENGTH] for item in cleaned if item)
    return list(unique)[:SCREENING_MAX_ITEMS]


def clean_domains(values: list[str]) -> list[str]:
    domains = (DOMAIN_PREFIX.sub("", value.strip().lower()).split("/")[0] for value in values)
    return clean_keywords([domain.lstrip(".") for domain in domains])


def clean_rules(rules: ScreeningRules) -> ScreeningRules:
    return ScreeningRules(
        ignore_keywords=clean_keywords(rules.ignore_keywords),
        ignore_domains=clean_domains(rules.ignore_domains),
        accept_keywords=clean_keywords(rules.accept_keywords),
        accept_domains=clean_domains(rules.accept_domains),
    )


def domain_of(sender: str) -> str:
    match = ADDRESS.search(sender.lower())
    return match.group(1).strip(".") if match else ""


def _in_domains(domain: str, domains: list[str]) -> bool:
    return any(domain == item or domain.endswith(f".{item}") for item in domains)


def _found(text: str, keywords: list[str]) -> str | None:
    return next((word for word in keywords if word in text), None)


def screening_reason(rules: ScreeningRules, sender: str, subject: str, body: str) -> str | None:
    domain = domain_of(sender)
    text = f"{subject}\n{body}".lower()
    if domain and _in_domains(domain, rules.ignore_domains):
        return f"Ignored: the sender domain {domain} is on the ignore list."
    blocked = _found(text, rules.ignore_keywords)
    if blocked:
        return f'Ignored: the email contains the ignored keyword "{blocked}".'
    if rules.accept_domains and not _in_domains(domain, rules.accept_domains):
        return "Ignored: the sender domain is not on the accepted list."
    if rules.accept_keywords and _found(text, rules.accept_keywords) is None:
        return "Ignored: the email has none of the accepted keywords."
    return None
