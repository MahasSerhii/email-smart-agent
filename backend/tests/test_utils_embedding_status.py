from email_agent.constants.enums import EmbeddingState
from email_agent.utils.embedding_status import embedding_state


def test_no_model_means_not_set() -> None:
    assert embedding_state("", ["bge-m3"], True) is EmbeddingState.NOT_SET


def test_an_installed_model_is_ready_with_or_without_the_latest_tag() -> None:
    assert embedding_state("bge-m3", ["bge-m3:latest"], True) is EmbeddingState.READY
    assert embedding_state("bge-m3", ["bge-m3"], True) is EmbeddingState.READY


def test_a_missing_model_is_not_installed() -> None:
    assert embedding_state("bge-m3", ["qwen2.5:7b"], True) is EmbeddingState.NOT_INSTALLED


def test_an_unreachable_provider_is_reported_before_the_model_is_checked() -> None:
    assert embedding_state("bge-m3", [], False) is EmbeddingState.UNREACHABLE
