from email_agent.constants.limits import MAX_REFERENCE_URLS, SCENARIO_URL_MAX_LENGTH
from email_agent.exceptions import FieldError, ValidationFailedError
from email_agent.utils.url_template import is_valid_url

URLS_FIELD = "referenceUrls"


def check_reference_urls(urls: tuple[str, ...]) -> tuple[str, ...]:
    cleaned = tuple(dict.fromkeys(url.strip() for url in urls if url.strip()))
    if len(cleaned) > MAX_REFERENCE_URLS:
        raise ValidationFailedError(
            [FieldError(URLS_FIELD, f"Use at most {MAX_REFERENCE_URLS} addresses")]
        )
    for url in cleaned:
        if len(url) > SCENARIO_URL_MAX_LENGTH or not is_valid_url(url):
            raise ValidationFailedError([FieldError(URLS_FIELD, "Use http or https addresses")])
    return cleaned
