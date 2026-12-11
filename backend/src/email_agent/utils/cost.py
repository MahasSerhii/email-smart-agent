from email_agent.config import Settings
from email_agent.constants.enums import UsageKind
from email_agent.constants.limits import MAX_AUDIO_SECONDS, TOKENS_PER_MILLION

SECONDS_PER_MINUTE = 60


def estimate_cost_usd(
    kind: UsageKind, tokens_in: int, tokens_out: int, settings: Settings
) -> float:
    if kind is UsageKind.CHAT:
        return (
            tokens_in * settings.LLM_PRICE_INPUT_PER_MTOK
            + tokens_out * settings.LLM_PRICE_OUTPUT_PER_MTOK
        ) / TOKENS_PER_MILLION
    return settings.LLM_PRICE_TRANSCRIBE_PER_MINUTE * MAX_AUDIO_SECONDS / SECONDS_PER_MINUTE
