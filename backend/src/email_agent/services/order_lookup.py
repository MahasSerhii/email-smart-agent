from uuid import UUID

from email_agent.models.json_types import JsonObject
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.crm_client import CrmClient
from email_agent.utils.table_rows import own_rows, parse_table, row_record

LOOKUP_SOURCE_CHARS = 20000
NOT_FOUND_NOTE = (
    "No record for this order number in the connected data. This does not prove the order "
    "does not exist: ask the customer to check the number."
)


class OrderLookup:
    def __init__(self, sources: SourcesRepository, crm: CrmClient) -> None:
        self._sources = sources
        self._crm = crm

    async def find(self, owner_id: UUID, sender: str, order_id: str) -> JsonObject:
        for hit in await self._sources.find_containing(owner_id, order_id, LOOKUP_SOURCE_CHARS):
            table = parse_table(hit.text)
            if table is None:
                continue
            rows = own_rows(table, sender, [order_id], need_reference=True)
            if rows:
                return {
                    "found": True,
                    "orderId": order_id,
                    "source": hit.name,
                    "record": dict(row_record(table, rows[0])),
                }
        order = await self._crm.get_order(order_id)
        if order is None:
            return {"orderId": order_id, "found": False, "note": NOT_FOUND_NOTE}
        return {
            "found": True,
            "orderId": order.order_id,
            "status": order.status,
            "items": [{"name": item.name, "quantity": item.quantity} for item in order.items],
            "carrier": order.carrier,
            "trackingNumber": order.tracking_number,
            "estimatedDelivery": order.estimated_delivery,
        }
