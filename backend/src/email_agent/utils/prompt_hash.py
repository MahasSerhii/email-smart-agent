import hashlib

from email_agent.models.llm import ChatPrompt

SEPARATOR = "\n---\n"


def prompt_hash(prompt: ChatPrompt) -> str:
    return hashlib.sha256(f"{prompt.system}{SEPARATOR}{prompt.user}".encode()).hexdigest()
