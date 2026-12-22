import asyncio

import httpx

from email_agent.config import Settings
from email_agent.constants.enums import HttpMethod
from email_agent.constants.limits import API_RESPONSE_MAX_BYTES, API_TIMEOUT_SECONDS
from email_agent.integration_exceptions import ApiCallFailedError, ApiHostBlockedError
from email_agent.models.json_types import JsonObject
from email_agent.utils.host_guard import is_public_host
from email_agent.utils.url_template import host_of

HTTP_OK_MIN = 200
HTTP_OK_MAX = 300


class ApiResponse:
    def __init__(self, status: int, text: str, content_type: str = "", location: str = "") -> None:
        self.status = status
        self.text = text
        self.content_type = content_type
        self.location = location

    @property
    def ok(self) -> bool:
        return HTTP_OK_MIN <= self.status < HTTP_OK_MAX


class ApiCaller:
    def __init__(
        self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self._settings = settings
        self._transport = transport

    async def call(
        self,
        method: HttpMethod,
        url: str,
        headers: dict[str, str],
        body: JsonObject | None = None,
        max_bytes: int = API_RESPONSE_MAX_BYTES,
    ) -> ApiResponse:
        await self._guard(url)
        try:
            async with (
                httpx.AsyncClient(
                    transport=self._transport,
                    timeout=API_TIMEOUT_SECONDS,
                    follow_redirects=False,
                ) as client,
                client.stream(method, url, headers=headers, json=body) as response,
            ):
                collected = bytearray()
                async for chunk in response.aiter_bytes():
                    collected.extend(chunk)
                    if len(collected) > max_bytes:
                        break
                text = bytes(collected[:max_bytes]).decode("utf-8", errors="replace")
                return ApiResponse(
                    response.status_code,
                    text,
                    response.headers.get("content-type", ""),
                    response.headers.get("location", ""),
                )
        except httpx.HTTPError as error:
            raise ApiCallFailedError(type(error).__name__) from error

    async def _guard(self, url: str) -> None:
        if self._settings.ALLOW_PRIVATE_API_HOSTS:
            return
        host = host_of(url)
        if not await asyncio.to_thread(is_public_host, host):
            raise ApiHostBlockedError(host)
