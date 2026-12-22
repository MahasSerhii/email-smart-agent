import re

MESSAGE_ID = re.compile(r"<([^<>\s]+)>")


def _ids(header: str) -> list[str]:
    return MESSAGE_ID.findall(header)


def referenced_ids(in_reply_to: str, references: str) -> list[str]:
    return list(dict.fromkeys([*_ids(references), *_ids(in_reply_to)]))


def thread_key(message_id: str, in_reply_to: str, references: str) -> str | None:
    for header in (references, in_reply_to, message_id):
        found = _ids(header)
        if found:
            return found[0]
    return None
