from email_agent.utils.table_rows import (
    is_personal,
    order_references,
    own_rows,
    parse_table,
    render_rows,
    row_record,
)

ORDERS = (
    "order_id,customer_email,status,tracking\n"
    "ORD-2001,anna@example.com,shipped,PB1\n"
    "ORD-2002,bob@example.com,processing,\n"
    "ORD-2003,anna@example.com,delivered,PB3\n"
)
PRICES = "item\tprice\nwinter jacket\t99 EUR\nboots\t120 EUR\n"


def test_prose_is_not_a_table() -> None:
    assert parse_table("Our returns policy says: you may return items.\nSee the shop.") is None


def test_a_comma_file_is_read_with_its_header() -> None:
    table = parse_table(ORDERS)
    assert table is not None
    assert table.header[0] == "order_id"
    assert len(table.rows) == 3


def test_a_sender_only_gets_their_own_rows() -> None:
    table = parse_table(ORDERS)
    assert table is not None
    rows = own_rows(table, "Anna@Example.com", [], need_reference=False)
    assert [row[0] for row in rows] == ["ORD-2001", "ORD-2003"]
    assert own_rows(table, "eve@example.com", ["ORD-2002"], need_reference=False) == []


def test_a_lookup_needs_the_order_to_belong_to_the_sender() -> None:
    table = parse_table(ORDERS)
    assert table is not None
    assert own_rows(table, "anna@example.com", ["ORD-2002"], need_reference=True) == []
    assert (
        own_rows(table, "anna@example.com", ["ORD-2003"], need_reference=True)[0][0] == "ORD-2003"
    )


def test_a_price_list_is_not_personal() -> None:
    table = parse_table(PRICES)
    assert table is not None
    assert not is_personal(table)
    assert len(own_rows(table, "anna@example.com", [], need_reference=False)) == 2


def test_rows_render_back_with_the_header_and_records_hide_addresses() -> None:
    table = parse_table(ORDERS)
    assert table is not None
    rows = own_rows(table, "anna@example.com", [], need_reference=False)
    assert render_rows(table, rows).splitlines()[0] == "order_id,customer_email,status,tracking"
    assert "customer_email" not in row_record(table, rows[0])
    assert row_record(table, rows[0])["status"] == "shipped"


def test_order_references_are_found_in_text() -> None:
    assert order_references("Where are ord-2001 and ORD-2002?") == ["ORD-2001", "ORD-2002"]
