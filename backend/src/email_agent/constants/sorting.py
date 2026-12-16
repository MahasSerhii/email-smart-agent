from enum import StrEnum


class EmailSort(StrEnum):
    RECEIVED = "received"
    URGENCY = "urgency"
    CATEGORY = "category"
    SENDER = "sender"
    SUBJECT = "subject"
    STATUS = "status"
    LABEL = "label"
    STARRED = "starred"
    ATTACHMENTS = "attachments"


class SortOrder(StrEnum):
    ASC = "asc"
    DESC = "desc"
