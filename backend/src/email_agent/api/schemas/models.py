from pydantic import Field

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import EmbeddingState
from email_agent.constants.limits import MODEL_NAME_MAX_LENGTH


class ModelsView(ApiModel):
    chat_model: str
    vision_model: str
    available: list[str]
    reachable: bool
    embedding_model: str
    embedding_state: EmbeddingState


class SelectModelsRequest(ApiModel):
    chat_model: str = Field(min_length=1, max_length=MODEL_NAME_MAX_LENGTH)
    vision_model: str = Field(max_length=MODEL_NAME_MAX_LENGTH)
