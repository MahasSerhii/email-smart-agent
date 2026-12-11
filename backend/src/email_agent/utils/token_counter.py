from email_agent.constants.limits import CHARS_PER_TOKEN
from email_agent.models.llm import ChatPrompt


def count_tokens(text: str) -> int:
    return max(1, -(-len(text) // CHARS_PER_TOKEN)) if text else 0


def count_prompt_tokens(prompt: ChatPrompt) -> int:
    return count_tokens(prompt.system) + count_tokens(prompt.user)
