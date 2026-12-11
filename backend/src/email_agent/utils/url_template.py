from urllib.parse import quote, urlsplit

from email_agent.constants.limits import ALLOWED_URL_SCHEMES

PLACEHOLDERS = ("sender", "subject", "email_id")


def fill_url(template: str, values: dict[str, str]) -> str:
    url = template
    for name in PLACEHOLDERS:
        url = url.replace("{" + name + "}", quote(values.get(name, ""), safe=""))
    return url


def is_valid_url(url: str) -> bool:
    parts = urlsplit(url.strip())
    return parts.scheme in ALLOWED_URL_SCHEMES and bool(parts.hostname) and not parts.username


def host_of(url: str) -> str:
    return urlsplit(url).hostname or ""
