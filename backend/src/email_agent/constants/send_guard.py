from enum import StrEnum

SENT_WINDOW_HOURS = 24


class SendFailure(StrEnum):
    OWN_ADDRESS = "own_address"
    DAILY_LIMIT = "daily_limit"
    NOT_CONFIGURED = "not_configured"
    PROVIDER = "provider"
