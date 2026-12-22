from email_agent.constants.enums import EmbeddingState

LATEST_TAG = ":latest"


def embedding_state(model: str, available: list[str], reachable: bool) -> EmbeddingState:
    if not model:
        return EmbeddingState.NOT_SET
    if not reachable:
        return EmbeddingState.UNREACHABLE
    names = {model, f"{model}{LATEST_TAG}"}
    return EmbeddingState.READY if names & set(available) else EmbeddingState.NOT_INSTALLED
