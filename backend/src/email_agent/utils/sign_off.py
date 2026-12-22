GENERIC_SIGN_OFFS = frozenset(
    {
        "customer care",
        "kundenservice",
        "zákaznická podpora",
        "служба підтримки",
        "atención al cliente",
        "service client",
    }
)


def apply_sign_off(body: str, sign_off: str) -> str:
    wanted = sign_off.strip()
    if not wanted:
        return body
    lines = body.rstrip().split("\n")
    if lines[-1].strip().rstrip(".").lower() not in GENERIC_SIGN_OFFS:
        return body
    return "\n".join([*lines[:-1], wanted])
