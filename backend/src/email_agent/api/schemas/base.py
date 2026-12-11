from datetime import UTC, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, PlainSerializer
from pydantic.alias_generators import to_camel

UTC_SUFFIX = "Z"
OFFSET_ZERO = "+00:00"


def _to_utc_text(value: datetime) -> str:
    return value.astimezone(UTC).isoformat().replace(OFFSET_ZERO, UTC_SUFFIX)


UtcDatetime = Annotated[datetime, PlainSerializer(_to_utc_text, return_type=str)]


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)
