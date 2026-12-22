def model_problems(
    chat: str, vision: str, available: list[str], reachable: bool, provider: str
) -> list[str]:
    if not reachable:
        return [f"The {provider} provider cannot be reached, so the model list is unknown."]
    problems: list[str] = []
    if chat and chat not in available:
        problems.append(f"Chat model {chat} is not installed on {provider}.")
    if vision and vision not in available:
        problems.append(f"Vision model {vision} is not installed on {provider}.")
    return problems
