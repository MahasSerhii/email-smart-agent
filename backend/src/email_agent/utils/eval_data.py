import json
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field

from email_agent.constants.enums import EmailCategory, ExpectedOutcome, ToolName

EVAL_FILE = "emails.json"


class Expected(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    category: EmailCategory
    outcome: ExpectedOutcome
    tools: list[ToolName]
    contains: list[str] = Field(default_factory=list)
    excludes: list[str] = Field(default_factory=list)
    excludes_pattern: list[str] = Field(default_factory=list, alias="excludesPattern")


class EvalSource(BaseModel):
    name: str = Field(min_length=1)
    text: str = Field(min_length=1)


class EvalEmail(BaseModel):
    id: str = Field(min_length=1)
    language: str = Field(min_length=2, max_length=2)
    injection: bool
    raw: str = Field(min_length=1)
    expected: Expected
    sources: list[EvalSource] = Field(default_factory=list)


class EvalDataset(BaseModel):
    version: str = Field(min_length=1)
    created_on: str = Field(alias="createdOn", min_length=1)
    note: str
    emails: list[EvalEmail] = Field(min_length=1)


def load_eval_dataset(eval_dir: str) -> EvalDataset:
    text = Path(eval_dir, EVAL_FILE).read_text(encoding="utf-8")
    return EvalDataset.model_validate(json.loads(text))
