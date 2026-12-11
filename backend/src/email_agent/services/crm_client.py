import httpx
from pydantic import BaseModel, ValidationError

from email_agent.constants.enums import OrderStatus, ToolName
from email_agent.constants.limits import TOOL_TIMEOUT_SECONDS
from email_agent.exceptions import ToolFailedError
from email_agent.models.domain import Order, OrderItem

NOT_FOUND = 404


class CrmItem(BaseModel):
    name: str
    quantity: int


class CrmOrder(BaseModel):
    orderId: str
    status: OrderStatus
    items: list[CrmItem]
    carrier: str | None
    trackingNumber: str | None
    estimatedDelivery: str | None


class CrmClient:
    def __init__(self, base_url: str, client: httpx.AsyncClient | None = None) -> None:
        self._base_url = base_url.rstrip("/")
        self._client = client or httpx.AsyncClient(timeout=TOOL_TIMEOUT_SECONDS)

    async def get_order(self, order_id: str) -> Order | None:
        try:
            response = await self._client.get(f"{self._base_url}/orders/{order_id}")
        except httpx.HTTPError as error:
            raise ToolFailedError(ToolName.LOOKUP_ORDER, str(error) or "CRM unreachable") from error
        if response.status_code == NOT_FOUND:
            return None
        if not response.is_success:
            message = f"CRM answered {response.status_code}"
            raise ToolFailedError(ToolName.LOOKUP_ORDER, message)
        try:
            data = CrmOrder.model_validate_json(response.content)
        except (ValidationError, ValueError) as error:
            message = "CRM answer has an unexpected shape"
            raise ToolFailedError(ToolName.LOOKUP_ORDER, message) from error
        return Order(
            order_id=data.orderId,
            status=data.status,
            items=[OrderItem(name=item.name, quantity=item.quantity) for item in data.items],
            carrier=data.carrier,
            tracking_number=data.trackingNumber,
            estimated_delivery=data.estimatedDelivery,
        )

    async def close(self) -> None:
        await self._client.aclose()
