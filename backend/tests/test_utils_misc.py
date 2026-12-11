from email_agent.constants.enums import UsageKind
from email_agent.models.llm import ChatPrompt
from email_agent.utils.cost import estimate_cost_usd
from email_agent.utils.prompt_hash import prompt_hash
from email_agent.utils.token_counter import count_prompt_tokens, count_tokens
from tests.conftest import make_settings


def test_prompt_hash_is_stable_and_sensitive() -> None:
    first = prompt_hash(ChatPrompt("a", "b"))
    assert first == prompt_hash(ChatPrompt("a", "b"))
    assert first != prompt_hash(ChatPrompt("a", "c"))
    assert len(first) == 64


def test_count_tokens_estimates_by_length() -> None:
    assert count_tokens("") == 0
    assert count_tokens("abcd") == 1
    assert count_tokens("abcde") == 2
    assert count_prompt_tokens(ChatPrompt("abcd", "abcd")) == 2


def test_chat_cost_uses_prices_per_million() -> None:
    cost = estimate_cost_usd(UsageKind.CHAT, 1_000_000, 500_000, make_settings())
    assert cost == 2.0


def test_transcription_cost_is_per_clip() -> None:
    settings = make_settings(LLM_PRICE_TRANSCRIBE_PER_MINUTE=0.6)
    assert estimate_cost_usd(UsageKind.TRANSCRIPTION, 0, 0, settings) == 0.3
