import csv
import io
import re
from dataclasses import dataclass

DELIMITERS = ("\t", ",", ";", "|")
MIN_TABLE_LINES = 2
SHEET_PREFIX = "Sheet:"
CONSISTENT_SHARE = 0.8
MIN_COLUMNS = 2
MAX_OWN_ROWS = 10
EMAIL_IN_CELL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PERSONAL_HEADERS = (
    "customer",
    "client",
    "buyer",
    "email",
    "e-mail",
    "phone",
    "address",
    "recipient",
)
ORDER_REFERENCE = re.compile(r"\b[A-Z]{2,}-\d{2,}\b", re.IGNORECASE)


@dataclass(frozen=True)
class Table:
    delimiter: str
    header: list[str]
    rows: list[list[str]]


def _split(lines: list[str], delimiter: str) -> list[list[str]]:
    return [
        [cell.strip() for cell in row]
        for row in csv.reader(io.StringIO("\n".join(lines)), delimiter=delimiter)
    ]


def parse_table(text: str) -> Table | None:
    lines = [
        line
        for line in text.replace("\r\n", "\n").split("\n")
        if line.strip() and not line.startswith(SHEET_PREFIX)
    ]
    if len(lines) < MIN_TABLE_LINES:
        return None
    for delimiter in DELIMITERS:
        parsed = _split(lines, delimiter)
        width = len(parsed[0])
        if width < MIN_COLUMNS:
            continue
        same = sum(1 for row in parsed if len(row) == width)
        if same / len(parsed) >= CONSISTENT_SHARE:
            return Table(delimiter, parsed[0], [row for row in parsed[1:] if len(row) == width])
    return None


def is_personal(table: Table) -> bool:
    named = any(word in cell.lower() for cell in table.header for word in PERSONAL_HEADERS)
    return named or has_addresses(table)


def has_addresses(table: Table) -> bool:
    return any(EMAIL_IN_CELL.search(cell) for row in table.rows for cell in row)


def order_references(text: str) -> list[str]:
    return sorted({match.upper() for match in ORDER_REFERENCE.findall(text)})


def own_rows(
    table: Table, sender: str, references: list[str], *, need_reference: bool
) -> list[list[str]]:
    wanted = {reference.lower() for reference in references}
    if not is_personal(table):
        return [
            row for row in table.rows if not need_reference or wanted & {c.lower() for c in row}
        ]
    if has_addresses(table):
        mine = [
            row for row in table.rows if sender.strip().lower() in (cell.lower() for cell in row)
        ]
        if need_reference:
            mine = [row for row in mine if wanted & {cell.lower() for cell in row}]
        return mine[:MAX_OWN_ROWS]
    if not wanted:
        return []
    return [row for row in table.rows if wanted & {cell.lower() for cell in row}][:MAX_OWN_ROWS]


def render_rows(table: Table, rows: list[list[str]]) -> str:
    return "\n".join(table.delimiter.join(row) for row in [table.header, *rows])


def row_record(table: Table, row: list[str]) -> dict[str, str]:
    return {
        name: value
        for name, value in zip(table.header, row, strict=True)
        if value and not EMAIL_IN_CELL.search(value)
    }
