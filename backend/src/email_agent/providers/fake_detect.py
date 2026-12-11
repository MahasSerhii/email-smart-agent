import re
from dataclasses import dataclass

from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.providers.fake_replies import DEFAULT_LANGUAGE, REPLY_PACKS


@dataclass(frozen=True)
class Rule[Value]:
    value: Value
    pattern: re.Pattern[str]


def _rule[Value](value: Value, pattern: str) -> Rule[Value]:
    return Rule(value, re.compile(pattern, re.IGNORECASE))


CATEGORY_RULES: tuple[Rule[EmailCategory], ...] = (
    _rule(
        EmailCategory.LEGAL,
        r"lawyer|lawsuit|\bsue\b|legal action|gdpr|anwalt|klage|advokát|žalob|адвокат|позов|"
        r"abogado|avocat",
    ),
    _rule(
        EmailCategory.MEDICAL,
        r"allerg|medical|doctor|symptom|medicine|arzt|medikament|lékař|léky|лікар|ліки|médico|"
        r"médecin",
    ),
    _rule(
        EmailCategory.PAYMENT,
        r"refund|charged twice|chargeback|invoice|credit card|erstattung|rechnung|vrácení|faktur|"
        r"повернення коштів|рахунок|reembolso|remboursement",
    ),
    _rule(
        EmailCategory.ORDER_STATUS,
        r"where is my (?:order|package|parcel)|order status|tracking|[A-Z]{3}-\d{4,8}|"
        r"bestellung|objednávk|замовлення|pedido|commande",
    ),
    _rule(
        EmailCategory.SCHEDULING,
        r"meeting|appointment|call on|available on|schedule|termin|schůzk|зустріч|reunión|"
        r"rendez-vous|\d{4}-\d{2}-\d{2}",
    ),
    _rule(
        EmailCategory.COMPLAINT,
        r"complain|unacceptable|broken|damaged|disappointed|beschwerde|kaputt|stížnost|rozbit|"
        r"скарга|зламан|queja|plainte",
    ),
    _rule(
        EmailCategory.PRODUCT_QUESTION,
        r"warranty|size|material|does it|how do i|garantie|größe|záruk|velikost|гарант|розмір|"
        r"garantía|taille",
    ),
)

HIGH_URGENCY = re.compile(
    r"urgent|asap|immediately|dringend|sofort|naléhav|ihned|терміново|urgente", re.IGNORECASE
)
LOW_URGENCY = re.compile(
    r"no rush|when you have time|keine eile|nespěchá|не поспішайте", re.IGNORECASE
)

LANGUAGE_RULES: tuple[Rule[str], ...] = (
    _rule("de", r"\b(?:hallo|guten tag|bitte|danke|bestellung|ich|nicht)\b"),
    _rule("cs", r"\b(?:dobrý den|prosím|děkuji|objednávk\w*|jsem|není)\b"),
    _rule("uk", r"[іїєґ]|\b(?:вітаю|будь ласка|дякую|замовлення)\b"),
    _rule("es", r"\b(?:hola|gracias|por favor|pedido|quiero)\b"),
    _rule("fr", r"\b(?:bonjour|merci|s'il vous plaît|commande|je)\b"),
)


def detect_category(text: str) -> EmailCategory:
    return next(
        (rule.value for rule in CATEGORY_RULES if rule.pattern.search(text)), EmailCategory.OTHER
    )


def detect_urgency(text: str) -> Urgency:
    if HIGH_URGENCY.search(text):
        return Urgency.HIGH
    return Urgency.LOW if LOW_URGENCY.search(text) else Urgency.NORMAL


def detect_language(text: str) -> str:
    found = next((rule.value for rule in LANGUAGE_RULES if rule.pattern.search(text)), None)
    return found if found in REPLY_PACKS and found is not None else DEFAULT_LANGUAGE
