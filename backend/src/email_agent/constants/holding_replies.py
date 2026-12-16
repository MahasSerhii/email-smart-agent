from dataclasses import dataclass

from email_agent.constants.enums import Locale


@dataclass(frozen=True)
class HoldingReply:
    greeting: str
    body: str
    sign_off: str


HOLDING_REPLIES: dict[Locale, HoldingReply] = {
    Locale.EN: HoldingReply(
        "Hello,",
        "Thank you for your message. We need to check this before we can answer, "
        "so a manager will reply to you later.",
        "Best regards,\nCustomer Care",
    ),
    Locale.UK: HoldingReply(
        "Добрий день!",
        "Дякуємо за ваше повідомлення. Нам потрібно це уточнити, тому менеджер відповість вам "
        "пізніше.",
        "Дякуємо,\nCustomer Care",
    ),
    Locale.CS: HoldingReply(
        "Dobrý den,",
        "děkujeme za vaši zprávu. Musíme si to ověřit, proto vám manažer odpoví později.",
        "S pozdravem\nCustomer Care",
    ),
    Locale.DE: HoldingReply(
        "Guten Tag,",
        "vielen Dank für Ihre Nachricht. Wir müssen das zuerst prüfen, deshalb meldet sich ein "
        "Manager später bei Ihnen.",
        "Mit freundlichen Grüßen\nCustomer Care",
    ),
}
