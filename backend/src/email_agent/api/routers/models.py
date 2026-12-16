from fastapi import APIRouter

from email_agent.api.deps import ContainerDep
from email_agent.api.mappers import to_models_view
from email_agent.api.schemas.models import ModelsView, SelectModelsRequest

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("", summary="The models in use and the models the provider has installed")
async def get_models(container: ContainerDep) -> ModelsView:
    return to_models_view(await container.models.options())


@router.put(
    "", summary="Choose the chat and vision models; an empty vision model means the chat model"
)
async def put_models(body: SelectModelsRequest, container: ContainerDep) -> ModelsView:
    return to_models_view(await container.models.select(body.chat_model, body.vision_model))
