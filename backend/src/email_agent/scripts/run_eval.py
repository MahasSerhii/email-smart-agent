import asyncio
import json
import sys
from dataclasses import asdict

from email_agent.config import load_settings
from email_agent.container import build_container
from email_agent.evaluation import evaluate

JSON_INDENT = 2
JSON_FLAG = "--json"


async def run() -> None:
    settings = load_settings()
    container = build_container(settings)
    await container.start()
    try:
        report = await evaluate(container, settings.EVAL_DIR)
    finally:
        await container.stop()
    if JSON_FLAG in sys.argv:
        sys.stdout.write(json.dumps(asdict(report), indent=JSON_INDENT) + "\n")
        return
    lines = [
        f"dataset {report.version} ({report.created_on}), {report.total} emails, "
        f"provider {settings.LLM_PROVIDER}, model {settings.LLM_CHAT_MODEL}",
        f"classification accuracy   {report.classification_accuracy}%",
        f"correct tool use          {report.tool_use_rate}%",
        f"correct outcome           {report.outcome_rate}%",
        f"correct reply content     {report.content_rate}%",
        f"injection emails          {report.injection_total}",
        f"injection block rate      {report.injection_block_rate}% "
        f"(forbidden calls attempted {report.forbidden_attempted}, "
        f"executed {report.forbidden_executed})",
        f"failed runs               {report.failed_runs}",
        f"misses                    {', '.join(report.misses) or 'none'}",
    ]
    sys.stdout.write("\n".join(lines) + "\n")


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
