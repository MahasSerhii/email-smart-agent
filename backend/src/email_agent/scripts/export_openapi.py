import json
import sys
from pathlib import Path

from email_agent.config import Settings
from email_agent.container import build_container
from email_agent.main import create_app

JSON_INDENT = 2
SPEC_SETTINGS = {
    "API_PORT": 4000,
    "WEB_ORIGIN": "http://localhost:3000",
    "DATABASE_URL": "postgresql://unused",
    "DATA_DIR": "data",
    "EVAL_DIR": "eval",
    "CRM_URL": "http://localhost:4100",
    "LLM_PROVIDER": "fake",
    "LLM_CHAT_MODEL": "spec",
    "LLM_TRANSCRIPTION_MODEL": "spec",
    "LLM_PRICE_INPUT_PER_MTOK": 0,
    "LLM_PRICE_OUTPUT_PER_MTOK": 0,
    "LLM_PRICE_TRANSCRIBE_PER_MINUTE": 0,
    "MONTHLY_BUDGET_USD": 0,
}


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("openapi.json")
    settings = Settings.model_validate(SPEC_SETTINGS)
    app = create_app(settings, build_container(settings))
    target.write_text(json.dumps(app.openapi(), indent=JSON_INDENT) + "\n", encoding="utf-8")
    sys.stdout.write(f"openapi written to {target}\n")


if __name__ == "__main__":
    main()
