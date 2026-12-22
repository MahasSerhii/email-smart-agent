import httpx
import pytest

from email_agent.container import Container
from email_agent.exceptions import ModelNotAvailableError
from email_agent.models.llm import ModelChoice
from email_agent.repositories.app_settings import AppSettingsRepository
from email_agent.services.models_service import ModelsService
from tests.helpers import ScriptedProvider

INSTALLED = ["llama3.2-vision", "qwen2.5:7b", "mistral:7b"]


class ListingProvider(ScriptedProvider):
    def __init__(self, models: list[str] | None, fail: bool = False) -> None:
        super().__init__()
        self._models = models or []
        self._fail = fail

    async def list_models(self) -> list[str]:
        if self._fail:
            raise RuntimeError("provider is down")
        return self._models


def _service(container: Container, provider: ListingProvider) -> tuple[ModelsService, ModelChoice]:
    choice = ModelChoice("qwen2.5:7b", "")
    return ModelsService(provider, choice, AppSettingsRepository(container.db)), choice


async def test_the_api_reports_the_model_in_use(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/models")
    assert response.status_code == 200
    body = response.json()
    assert body["chatModel"]
    assert body["reachable"] is True
    assert body["available"] == []


async def test_an_unknown_model_is_rejected_with_its_error_code(client: httpx.AsyncClient) -> None:
    response = await client.put("/api/models", json={"chatModel": "nope", "visionModel": ""})
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "MODEL_NOT_AVAILABLE"


async def test_an_empty_chat_model_is_a_validation_error(client: httpx.AsyncClient) -> None:
    response = await client.put("/api/models", json={"chatModel": "", "visionModel": ""})
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_FAILED"


async def test_installed_models_are_listed_and_the_choice_is_saved(container: Container) -> None:
    service, choice = _service(container, ListingProvider(INSTALLED))
    options = await service.options()
    assert options.available == INSTALLED
    saved = await service.select("mistral:7b", "llama3.2-vision")
    assert (saved.chat, saved.vision) == ("mistral:7b", "llama3.2-vision")
    assert choice.chat == "mistral:7b"
    fresh, fresh_choice = _service(container, ListingProvider(INSTALLED))
    await fresh.restore()
    assert (fresh_choice.chat, fresh_choice.vision) == ("mistral:7b", "llama3.2-vision")


async def test_a_model_that_is_not_installed_cannot_be_selected(container: Container) -> None:
    service, choice = _service(container, ListingProvider(INSTALLED))
    with pytest.raises(ModelNotAvailableError):
        await service.select("gpt-4o-mini", "")
    assert choice.chat == "qwen2.5:7b"


async def test_an_unreachable_provider_still_allows_a_choice(container: Container) -> None:
    service, _ = _service(container, ListingProvider(None, fail=True))
    options = await service.options()
    assert options.reachable is False
    assert options.available == []
    saved = await service.select("qwen2.5:7b", "")
    assert saved.chat == "qwen2.5:7b"


async def test_an_empty_vision_model_falls_back_to_the_chat_model() -> None:
    choice = ModelChoice("qwen2.5:7b", "")
    assert choice.vision_or_chat == "qwen2.5:7b"
    choice.vision = "llama3.2-vision"
    assert choice.vision_or_chat == "llama3.2-vision"


async def test_the_embedding_model_is_reported_with_its_state(container: Container) -> None:
    provider = ListingProvider(["qwen2.5:7b", "bge-m3:latest"])
    choice = ModelChoice("qwen2.5:7b", "")
    ready = ModelsService(provider, choice, AppSettingsRepository(container.db), "bge-m3")
    assert (await ready.options()).embedding_state.value == "ready"
    missing = ModelsService(
        ListingProvider(["qwen2.5:7b"]), choice, AppSettingsRepository(container.db), "bge-m3"
    )
    assert (await missing.options()).embedding_state.value == "not_installed"
    assert any("bge-m3" in item for item in await missing.check("ollama"))
    unset = ModelsService(provider, choice, AppSettingsRepository(container.db))
    assert (await unset.options()).embedding_state.value == "not_set"
