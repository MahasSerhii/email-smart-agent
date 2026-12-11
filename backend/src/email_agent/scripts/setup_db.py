import asyncio
import sys
from pathlib import Path

import psycopg

from email_agent.config import load_settings

SCHEMA_FILE = Path(__file__).resolve().parents[3] / "schema.sql"
RESET_FLAG = "--reset"
RESET_SQL = "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"


async def run() -> None:
    settings = load_settings()
    async with await psycopg.AsyncConnection.connect(settings.DATABASE_URL, autocommit=True) as db:
        if RESET_FLAG in sys.argv:
            await db.execute(RESET_SQL)
            sys.stdout.write("database emptied\n")
        await db.execute(SCHEMA_FILE.read_text(encoding="utf-8"))
        sys.stdout.write("schema ready\n")


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
