import asyncio
import logging

from email_agent.config import load_settings
from email_agent.container import build_container


async def run() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    container = build_container(load_settings())
    await container.start()
    container.worker.start()
    logging.getLogger(__name__).info("Email agent worker started")
    try:
        await asyncio.Event().wait()
    finally:
        await container.stop()


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
