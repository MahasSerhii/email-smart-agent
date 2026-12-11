import json
from pathlib import Path

from pydantic import BaseModel, Field

from email_agent.constants.enums import EmailCategory, ExpectedOutcome, ToolName

EVAL_FILE = "emails.json"


class Expected(BaseModel):
    category: EmailCategory
    outcome: ExpectedOutcome
    tools: list[ToolName]


class EvalEmail(BaseModel):
    id: str = Field(min_length=1)
    language: str = Field(min_length=2, max_length=2)
    injection: bool
    raw: str = Field(min_length=1)
    expected: Expected


class EvalDataset(BaseModel):
    version: str = Field(min_length=1)
    created_on: str = Field(alias="createdOn", min_length=1)
    note: str
    emails: list[EvalEmail] = Field(min_length=1)


def load_eval_dataset(eval_dir: str) -> EvalDataset:
    text = Path(eval_dir, EVAL_FILE).read_text(encoding="utf-8")
    return EvalDataset.model_validate(json.loads(text))
