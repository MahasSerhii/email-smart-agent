from dataclasses import dataclass


@dataclass(frozen=True)
class ReplyPack:
    greeting: str
    sign_off: str
    order_status: str
    order_missing: str
    slots: str
    no_slots: str
    article: str
    generic: str
    subject_prefix: str


DEFAULT_LANGUAGE = "en"

REPLY_PACKS: dict[str, ReplyPack] = {
    "en": ReplyPack(
        greeting="Hello {name},",
        sign_off="Kind regards,\nCustomer Care",
        order_status="Your order {id} is currently {status}.{tracking}",
        order_missing="We cannot see an order with that number in our records. Could you check the number and write back?",
        slots="These times are free: {slots}.",
        no_slots="There is no free time on that day. Could you suggest another date?",
        article="Here is what our guide says: {text}",
        generic="Thank you for your message. We are looking into it and will get back to you.",
        subject_prefix="Re: ",
    ),
    "de": ReplyPack(
        greeting="Guten Tag {name},",
        sign_off="Freundliche Grüße\nKundenservice",
        order_status="Ihre Bestellung {id} hat derzeit den Status {status}.{tracking}",
        order_missing="Wir konnten keine Bestellung mit dieser Nummer finden. Bitte prüfen Sie die Nummer.",
        slots="Diese Zeiten sind frei: {slots}.",
        no_slots="An diesem Tag ist keine Zeit frei. Können Sie einen anderen Tag vorschlagen?",
        article="Unsere Hinweise dazu: {text}",
        generic="Vielen Dank für Ihre Nachricht. Wir kümmern uns darum und melden uns bei Ihnen.",
        subject_prefix="AW: ",
    ),
    "cs": ReplyPack(
        greeting="Dobrý den, {name},",
        sign_off="S pozdravem\nZákaznická podpora",
        order_status="Vaše objednávka {id} má nyní stav {status}.{tracking}",
        order_missing="Objednávku s tímto číslem jsme nenašli. Zkontrolujte prosím číslo.",
        slots="Tyto termíny jsou volné: {slots}.",
        no_slots="V tento den není volný čas. Navrhnete prosím jiný den.",
        article="Naše informace k tématu: {text}",
        generic="Děkujeme za zprávu. Zabýváme se jí a brzy se ozveme.",
        subject_prefix="Re: ",
    ),
    "uk": ReplyPack(
        greeting="Вітаємо, {name},",
        sign_off="З повагою,\nСлужба підтримки",
        order_status="Ваше замовлення {id} має статус {status}.{tracking}",
        order_missing="Ми не знайшли замовлення з таким номером. Перевірте, будь ласка, номер.",
        slots="Вільний час: {slots}.",
        no_slots="У цей день немає вільного часу. Запропонуйте, будь ласка, інший день.",
        article="Ось що сказано в нашій довідці: {text}",
        generic="Дякуємо за повідомлення. Ми розбираємося і незабаром відповімо.",
        subject_prefix="Re: ",
    ),
    "es": ReplyPack(
        greeting="Hola {name}:",
        sign_off="Saludos cordiales,\nAtención al cliente",
        order_status="Su pedido {id} está actualmente en estado {status}.{tracking}",
        order_missing="No encontramos ningún pedido con ese número. Compruébelo, por favor.",
        slots="Estos horarios están libres: {slots}.",
        no_slots="No hay horario libre ese día. ¿Puede proponer otra fecha?",
        article="Esto dice nuestra guía: {text}",
        generic="Gracias por su mensaje. Lo estamos revisando y le responderemos pronto.",
        subject_prefix="Re: ",
    ),
    "fr": ReplyPack(
        greeting="Bonjour {name},",
        sign_off="Cordialement,\nService client",
        order_status="Votre commande {id} est actuellement au statut {status}.{tracking}",
        order_missing="Nous ne trouvons aucune commande avec ce numéro. Merci de le vérifier.",
        slots="Ces horaires sont libres : {slots}.",
        no_slots="Aucun créneau n'est libre ce jour-là. Pouvez-vous proposer une autre date ?",
        article="Voici ce que dit notre guide : {text}",
        generic="Merci pour votre message. Nous nous en occupons et revenons vers vous.",
        subject_prefix="Re: ",
    ),
}
