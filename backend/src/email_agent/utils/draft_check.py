import re
from datetime import date
from decimal import Decimal, InvalidOperation

MONTH_NAMES = (
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
)
MONTHS = {name: index for index, name in enumerate(MONTH_NAMES, start=1)}
MONTHS.update({name[:3]: index for name, index in list(MONTHS.items())})
WEEKDAYS = {
    name: index
    for index, name in enumerate(
        ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
    )
}
MONTH_PATTERN = "|".join(sorted(MONTHS, key=len, reverse=True))
WEEKDAY_PATTERN = "|".join(WEEKDAYS)
ORDER_ID = re.compile(r"\b[A-Z]{2,}-\d+\b")
PERCENT = re.compile(r"\b\d{1,3}(?:[.,]\d+)?\s?%")
MONEY = re.compile(
    r"[$€£]\s?\d[\d.,]*|\b\d[\d.,]*\s?(?:USD|EUR|GBP|CZK|UAH|Kč)\b|\d[\d.,]*\s?[$€£]",
    re.IGNORECASE,
)
DECIMAL_DIGITS = (1, 2)
NUMBER = re.compile(r"\d[\d.,]*\d|\d")
CODE = re.compile(r"\b[A-Z]{3,}\d{2,}\b|\b\d{2,}[A-Z]{3,}\b")
CLOCK_TIME = re.compile(r"\b\d{1,2}:\d{2}\b")
ISO_DATE = re.compile(r"\b(\d{4})-(\d{2})-(\d{2})\b")
WORDED_DATE = re.compile(
    rf"(?:\b(?P<weekday>{WEEKDAY_PATTERN}),?\s+)?"
    rf"(?:(?P<month_first>{MONTH_PATTERN})\.?\s+(?P<day_second>\d{{1,2}})"
    rf"|(?P<day_first>\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?(?P<month_second>{MONTH_PATTERN}))"
    r"(?:st|nd|rd|th)?(?:,?\s+(?P<year>\d{4}))?\b",
    re.IGNORECASE,
)
CALL_PROMISE = re.compile(
    r"\b(?:call|phone|ring)\s+(?:you|back)\b|\bgive\s+you\s+a\s+(?:call|ring)\b"
    r"|\b(?:suitable|convenient|good)\s+time\s+for\s+a\s+(?:call|chat|meeting)\b"
    r"|\bget\s+back\s+to\s+you\b|\bbe\s+in\s+touch\b|\breach\s+out\s+to\s+you\b"
    r"|\bcheck\s+(?:my|our|the)\s+(?:calendar|diary|schedule)\b|\bcontact\s+you\b"
    r"|\banrufen\b|\bmelde\w*\s+(?:mich|uns)\b|\bzavol[áa]m\b|\bzavolat\b|\bozvu\b",
    re.IGNORECASE,
)
CALL_PROMISE_UK = re.compile(r"зателефону\S*|подзвоню|зв'яжемось|зв'яжуся", re.IGNORECASE)
PROMISES_CALL = "promises a call or a contact that has no booked time"
EMPTY_PROGRESS = re.compile(
    r"\bas\s+soon\s+as\s+possible\b|\basap\b|\bworking\s+on\b|\blooking\s+into\b"
    r"|\bdoing\s+our\s+best\b|\b(?:very\s+)?soon\b|\bshortly\b|\bin\s+the\s+coming\s+days\b",
    re.IGNORECASE,
)
UNSUPPORTED_PROGRESS = "promises progress or a timeline that is not in the data"
PAST_DATE = "proposes a date that is already in the past"
WRONG_WEEKDAY = "names a weekday that does not match the date"
UNKNOWN_ORDER = "mentions an order number that is not in the data"
UNKNOWN_SLOT = "proposes a date or time that is not in the data or the email"
UNKNOWN_CODE = "mentions a code, price or percentage that is not in the data"
UNKNOWN_LINK = "contains a link to a site that is not in the data or the email"
UNKNOWN_CONTACT = "contains an email address or phone number that is not in the data or the email"
UNKNOWN_SKILL = "claims experience with something that is not in the data"
LINK = re.compile(r"(?:https?://|www\.)([a-z0-9.-]+\.[a-z]{2,})", re.IGNORECASE)
EMAIL_ADDRESS = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PHONE = re.compile(r"\+\d[\d ()-]{7,}\d")
EXPERIENCE = re.compile(r"\bexperience\s+(?:with|in|of)\s+([A-Z][A-Za-z0-9+#.]*)")


def _squash(text: str) -> str:
    return re.sub(r"\s+", "", text).lower()


def amount_of(text: str) -> Decimal | None:
    match = NUMBER.search(text)
    if match is None:
        return None
    digits = match.group(0)
    last = max(digits.rfind(","), digits.rfind("."))
    if last == -1:
        whole, fraction = digits, ""
    else:
        tail = digits[last + 1 :]
        if len(tail) not in DECIMAL_DIGITS:
            whole, fraction = re.sub(r"[.,]", "", digits), ""
        else:
            whole, fraction = re.sub(r"[.,]", "", digits[:last]), tail
    try:
        return Decimal(f"{whole}.{fraction}" if fraction else whole)
    except InvalidOperation:
        return None


def _amounts(text: str) -> set[Decimal]:
    return {value for item in NUMBER.findall(text) if (value := amount_of(item)) is not None}


def _unknown_amount(pattern: re.Pattern[str], draft: str, evidence: str) -> bool:
    known = _amounts(evidence)
    return any(
        (value := amount_of(match.group(0))) is None or value not in known
        for match in pattern.finditer(draft)
    )


def _bare(text: str) -> str:
    return re.sub(r"[\s-]+", "", text).upper()


def _known_tokens(text: str) -> set[str]:
    return {_bare(token) for token in re.findall(r"[A-Za-z0-9]+(?:[- ][A-Za-z0-9]+)?", text)} | {
        _bare(token) for token in re.findall(r"[A-Za-z0-9-]+", text)
    }


def _is_known(identifier: str, known: set[str]) -> bool:
    return _bare(identifier) in known


def _dated(year: int, month: int, day: int) -> date | None:
    try:
        return date(year, month, day)
    except ValueError:
        return None


def dates_in(text: str, today: date) -> list[tuple[date, int | None]]:
    found: list[tuple[date, int | None]] = []
    for match in ISO_DATE.finditer(text):
        value = _dated(int(match.group(1)), int(match.group(2)), int(match.group(3)))
        if value:
            found.append((value, None))
    for match in WORDED_DATE.finditer(text):
        month = MONTHS[(match.group("month_first") or match.group("month_second")).lower()]
        day = int(match.group("day_second") or match.group("day_first"))
        year = int(match.group("year")) if match.group("year") else today.year
        value = _dated(year, month, day)
        weekday = match.group("weekday")
        if value:
            found.append((value, WEEKDAYS[weekday.lower()] if weekday else None))
    return found


def _tokens(pattern: re.Pattern[str], text: str) -> set[str]:
    return {_squash(match.group(0)) for match in pattern.finditer(text)}


def _vague_promises(draft: str, given: str, squashed: str) -> list[str]:
    found: list[str] = []
    promised = CALL_PROMISE.search(draft) or CALL_PROMISE_UK.search(draft)
    if promised and not CLOCK_TIME.search(given):
        found.append(PROMISES_CALL)
    if any(_squash(item.group(0)) not in squashed for item in EMPTY_PROGRESS.finditer(draft)):
        found.append(UNSUPPORTED_PROGRESS)
    return found


def _invented_details(draft: str, evidence: str, echo: str) -> list[str]:
    problems: list[str] = []
    given_hosts = {
        host.lower().removeprefix("www.") for host in LINK.findall(f"{evidence}\n{echo}")
    }
    if any(host.lower().removeprefix("www.") not in given_hosts for host in LINK.findall(draft)):
        problems.append(UNKNOWN_LINK)
    given_text = f"{evidence}\n{echo}".lower()
    given_digits = re.sub(r"\D", "", given_text)
    if any(item.lower() not in given_text for item in EMAIL_ADDRESS.findall(draft)) or any(
        re.sub(r"\D", "", item) not in given_digits for item in PHONE.findall(draft)
    ):
        problems.append(UNKNOWN_CONTACT)
    lowered = evidence.lower()
    if any(term.lower().rstrip(".") not in lowered for term in EXPERIENCE.findall(draft)):
        problems.append(UNKNOWN_SKILL)
    return problems


def check_draft(
    draft: str, evidence: str, echo: str, today: date, strict_facts: bool = True
) -> list[str]:
    problems: list[str] = []
    known = _known_tokens(f"{evidence}\n{echo}")
    if any(not _is_known(item, known) for item in ORDER_ID.findall(draft)):
        problems.append(UNKNOWN_ORDER)
    if strict_facts:
        problems.extend(_invented_details(draft, evidence, echo))
    squashed = _squash(evidence)
    unknown_code = any(value not in squashed for value in _tokens(CODE, draft))
    if (
        unknown_code
        or _unknown_amount(MONEY, draft, evidence)
        or _unknown_amount(PERCENT, draft, evidence)
    ):
        problems.append(UNKNOWN_CODE)
    known_dates = {item for item, _ in dates_in(f"{evidence}\n{echo}", today)}
    for value, weekday in dates_in(draft, today):
        if value in known_dates:
            continue
        if value < today:
            problems.append(PAST_DATE)
        elif weekday is not None and value.weekday() != weekday:
            problems.append(WRONG_WEEKDAY)
        else:
            problems.append(UNKNOWN_SLOT)
    given = _squash(f"{evidence}\n{echo}")
    if any(_squash(item) not in given for item in CLOCK_TIME.findall(draft)):
        problems.append(UNKNOWN_SLOT)
    problems.extend(_vague_promises(draft, given, squashed))
    return list(dict.fromkeys(problems))
