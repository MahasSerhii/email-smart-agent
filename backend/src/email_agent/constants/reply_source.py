from enum import StrEnum


class ReplySource(StrEnum):
    MODEL_WITH_DATA = "model_with_data"
    MODEL = "model"
    FALLBACK = "fallback"
    TEMPLATE = "template"
