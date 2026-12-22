from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import SourceKind


class SourceRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    name: str
    filename: str
    content_type: str
    kind: SourceKind
    size_bytes: int
    chars: int
    enabled: bool
    created_at: datetime


class SourceDetailRow(SourceRow):
    text: str


class SourceHit(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    name: str
    kind: SourceKind
    text: str


class SourceUse(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    name: str
    kind: SourceKind


class UnindexedSource(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    text: str
    hash: str


class ChunkRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    source_id: UUID
    name: str
    kind: SourceKind
    position: int
    text: str
    embedding: list[float] | None = None


class PendingChunk(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    text: str
