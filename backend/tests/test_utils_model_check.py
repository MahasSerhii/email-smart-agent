from email_agent.utils.model_check import model_problems


def test_installed_models_give_no_problem() -> None:
    assert model_problems("a", "b", ["a", "b"], True, "ollama") == []


def test_a_missing_vision_model_is_named() -> None:
    problems = model_problems("a", "vision-x", ["a"], True, "ollama")
    assert problems == ["Vision model vision-x is not installed on ollama."]


def test_an_unreachable_provider_is_reported_once() -> None:
    assert len(model_problems("a", "b", [], False, "ollama")) == 1


def test_an_empty_vision_model_is_not_checked() -> None:
    assert model_problems("a", "", ["a"], True, "ollama") == []
