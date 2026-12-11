import httpx
import pytest

from email_agent.exceptions import ToolFailedError
from email_agent.services.crm_client import CrmClient

ORDER = {
    "orderId": "ORD-1",
    "status": "shipped",
    "items": [{"name": "Gloves", "quantity": 2}],
    "carrier": "PostBox",
    "trackingNumber": "PB1",
    "estimatedDelivery": "2026-12-16",
}


def _client(handler: httpx.MockTransport) -> CrmClient:
    return CrmClient("http://crm.test", httpx.AsyncClient(transport=handler))


async def test_returns_order() -> None:
    client = _client(httpx.MockTransport(lambda _: httpx.Response(200, json=ORDER)))
    order = await client.get_order("ORD-1")
    assert order is not None
    assert order.tracking_number == "PB1"
    assert order.items[0].quantity == 2


async def test_returns_none_for_missing_order() -> None:
    client = _client(httpx.MockTransport(lambda _: httpx.Response(404, json={})))
    assert await client.get_order("ORD-2") is None


async def test_server_error_becomes_tool_failure() -> None:
    client = _client(httpx.MockTransport(lambda _: httpx.Response(500)))
    with pytest.raises(ToolFailedError):
        await client.get_order("ORD-3")


async def test_unexpected_shape_becomes_tool_failure() -> None:
    client = _client(httpx.MockTransport(lambda _: httpx.Response(200, json={"status": "weird"})))
    with pytest.raises(ToolFailedError):
        await client.get_order("ORD-4")


async def test_network_error_becomes_tool_failure() -> None:
    def fail(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("down")

    with pytest.raises(ToolFailedError):
        await _client(httpx.MockTransport(fail)).get_order("ORD-5")
