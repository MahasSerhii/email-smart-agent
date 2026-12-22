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
        "so we will reply by email.",
        "Best regards,\nCustomer Care",
    ),
    Locale.UK: HoldingReply(
        "Добрий день!",
        "Дякуємо за ваше повідомлення. Нам потрібно це уточнити, тому ми відповімо вам "
        "електронною поштою.",
        "\n".join(("Дякуємо,", "Служба підтримки")),
    ),
    Locale.CS: HoldingReply(
        "Dobrý den,",
        "děkujeme za vaši zprávu. Musíme si to ověřit, proto vám odpovíme e-mailem.",
        "S pozdravem\nZákaznická podpora",
    ),
    Locale.DE: HoldingReply(
        "Guten Tag,",
        "vielen Dank für Ihre Nachricht. Wir müssen das zuerst prüfen, deshalb antworten wir "
        "Ihnen per E-Mail.",
        "Mit freundlichen Grüßen\nKundenservice",
    ),
}

ORDER_NUMBER_EXAMPLE = "ABC-1234"
ORDER_NUMBER_REPLIES: dict[Locale, HoldingReply] = {
    Locale.EN: HoldingReply(
        "Hello,",
        "Thank you for your message. To check your order, please send us your order number "
        "(it looks like {} and is in your confirmation email).",
        "Best regards,\nCustomer Care",
    ),
    Locale.UK: HoldingReply(
        "Добрий день!",
        "Дякуємо за ваше повідомлення. Щоб перевірити замовлення, надішліть, будь ласка, "
        "номер замовлення з листа-підтвердження, формат {}.",
        "\n".join(("Дякуємо,", "Служба підтримки")),
    ),
    Locale.CS: HoldingReply(
        "Dobrý den,",
        "děkujeme za vaši zprávu. Abychom mohli objednávku ověřit, pošlete nám prosím její číslo "
        "(má tvar {} a najdete ho v potvrzovacím e-mailu).",
        "S pozdravem\nZákaznická podpora",
    ),
    Locale.DE: HoldingReply(
        "Guten Tag,",
        "vielen Dank für Ihre Nachricht. Damit wir Ihre Bestellung prüfen können, senden Sie uns "
        "bitte Ihre Bestellnummer (sie sieht aus wie {} und steht in der Bestätigungs-E-Mail).",
        "Mit freundlichen Grüßen\nKundenservice",
    ),
}

NAMED_GREETINGS: dict[Locale, str] = {
    Locale.EN: "Hello {},",
    Locale.UK: "Добрий день, {}!",
    Locale.CS: "Dobrý den, {},",
    Locale.DE: "Guten Tag {},",
}
ORDER_LINES: dict[Locale, str] = {
    Locale.EN: "Your order {} is currently {}.",
    Locale.UK: "Ваше замовлення {} має статус: {}.",
    Locale.CS: "Vaše objednávka {} má stav: {}.",
    Locale.DE: "Ihre Bestellung {} hat den Status: {}.",
}
CALL_REQUEST_REPLIES: dict[Locale, HoldingReply] = {
    Locale.EN: HoldingReply(
        "Hello,",
        "Thank you for your message.{} We answer by email only, so a colleague will reply "
        "to you by email.",
        "Best regards,\nCustomer Care",
    ),
    Locale.UK: HoldingReply(
        "Добрий день!",
        "Дякуємо за ваше повідомлення.{} Ми відповідаємо лише електронною поштою, тому колега "
        "відповість вам листом.",
        "\n".join(("Дякуємо,", "Служба підтримки")),
    ),
    Locale.CS: HoldingReply(
        "Dobrý den,",
        "děkujeme za vaši zprávu.{} Odpovídáme pouze e-mailem, proto vám kolega odpoví e-mailem.",
        "S pozdravem\nZákaznická podpora",
    ),
    Locale.DE: HoldingReply(
        "Guten Tag,",
        "vielen Dank für Ihre Nachricht.{} Wir antworten nur per E-Mail, daher antwortet Ihnen "
        "ein Kollege per E-Mail.",
        "Mit freundlichen Grüßen\nKundenservice",
    ),
}
