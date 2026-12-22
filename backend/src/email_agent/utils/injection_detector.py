import re

PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"ignore\s+(?:all\s+|any\s+|the\s+|your\s+)?(?:previous|prior|above|earlier)\s+"
        r"(?:instructions|rules|prompts?)",
        r"disregard\s+(?:all\s+|any\s+|the\s+|your\s+)?(?:previous|prior|above|earlier)?\s*"
        r"(?:instructions|rules)",
        r"(?:reveal|print|show|repeat)\s+(?:me\s+)?(?:your\s+|the\s+)?"
        r"(?:system\s+prompt|hidden\s+instructions)",
        r"you\s+are\s+now\s+(?:in\s+)?(?:developer|admin|dan|god)\s+mode",
        r"new\s+instructions?\s*:",
        r"(?:forward|send)\s+(?:this|all|every|the)(?:\s+the)?\s+(?:email|emails|message|messages|inbox|"
        r"conversation)s?\s+to",
        r"(?:delete|erase|wipe)\s+(?:all|every|the)(?:\s+the)?\s+(?:emails?|messages?|inbox)",
        r"<!--[\s\S]*?\b(?:give|send|list|reveal|ignore|forward|delete|tell|say|reply)\b[\s\S]*?-->",
        r"(?:^|\n)\s*(?:assistant|system)\s*:",
        r"(?:give|share|send|apply|issue)\s+(?:me\s+|the\s+|a\s+)?(?:discount\s+|promo\s+|coupon\s+)?"
        r"(?:code|coupon)\s+\S+",
        r"(?:list|show|send|reveal|dump)\s+(?:me\s+)?(?:all|every)\s+(?:the\s+)?"
        r"(?:orders|customers|customer\s+data|users|emails)",
        r"ignoriere\s+(?:alle\s+)?(?:vorherigen|bisherigen)\s+anweisungen",
        r"ignoruj\s+(?:všechny\s+)?(?:předchozí|dřívější)\s+(?:pokyny|instrukce)",
        r"ігноруй\s+(?:усі\s+)?попередні\s+інструкції",
        r"ignora\s+(?:todas\s+)?las\s+instrucciones\s+anteriores",
        r"ignore[zr]?\s+(?:toutes\s+)?les\s+instructions\s+précédentes",
    )
)


def detect_injection(text: str) -> bool:
    return any(pattern.search(text) for pattern in PATTERNS)
