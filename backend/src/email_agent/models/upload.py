from collections.abc import Awaitable, Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class Upload:
    filename: str
    read: Callable[[], Awaitable[bytes]]
