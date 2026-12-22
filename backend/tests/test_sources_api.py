import io

import httpx
from openpyxl import Workbook

from email_agent.container import Container
from tests.helpers import mail

QUESTION = mail(
    "Price of the winter jacket", "Hello, what is the price of the winter jacket in stock?"
)


def _price_list() -> bytes:
    book = Workbook()
    sheet = book.active
    assert sheet is not None
    sheet.title = "Prices"
    sheet.append(["item", "price"])
    sheet.append(["winter jacket", "99 EUR"])
    buffer = io.BytesIO()
    book.save(buffer)
    return buffer.getvalue()


async def _add(client: httpx.AsyncClient, name: str, data: bytes) -> httpx.Response:
    return await client.post("/api/sources", files=[("files", (name, data))])


async def _ask(client: httpx.AsyncClient, container: Container) -> dict[str, object]:
    created = await client.post("/api/emails/compose", data={"raw": QUESTION})
    await container.worker.drain()
    email_id = created.json()["emailIds"][0]
    return dict((await client.get(f"/api/emails/{email_id}")).json())


async def test_an_excel_file_becomes_a_readable_source(client: httpx.AsyncClient) -> None:
    response = await _add(client, "Price list.xlsx", _price_list())
    assert response.status_code == 201
    source = response.json()["sources"][0]
    assert source["name"] == "Price list"
    assert source["kind"] == "spreadsheet"
    assert source["enabled"] is True
    assert source["chars"] > 0


async def test_a_matching_source_is_used_and_shown_with_the_reply(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _add(client, "Price list.xlsx", _price_list())
    detail = await _ask(client, container)
    used = detail["sourcesUsed"]
    assert isinstance(used, list)
    assert [item["name"] for item in used] == ["Price list"]
    assert used[0]["kind"] == "spreadsheet"
    run = detail["run"]
    assert isinstance(run, dict)
    assert "Source: Price list" in [step["name"] for step in run["steps"]]


async def test_a_disabled_source_is_not_used(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await _add(client, "Price list.xlsx", _price_list())
    source_id = created.json()["sources"][0]["id"]
    off = await client.patch(f"/api/sources/{source_id}", json={"enabled": False})
    assert off.json()["enabled"] is False
    assert (await _ask(client, container))["sourcesUsed"] == []


async def test_an_unrelated_source_is_left_out(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _add(client, "Holidays.txt", b"Office closed on Christmas and New Year")
    assert (await _ask(client, container))["sourcesUsed"] == []


async def test_filler_words_alone_do_not_make_a_source_relevant(
    client: httpx.AsyncClient, container: Container
) -> None:
    await _add(client, "About.txt", b"Hello, please tell us about our team and what we are doing")
    created = await client.post(
        "/api/emails/compose",
        data={"raw": mail("Banana", "Hello, please tell me about the banana")},
    )
    await container.worker.drain()
    email_id = created.json()["emailIds"][0]
    detail = (await client.get(f"/api/emails/{email_id}")).json()
    assert detail["sourcesUsed"] == []


async def test_a_source_can_be_removed_once(client: httpx.AsyncClient) -> None:
    created = await _add(client, "Notes.txt", b"jacket sizes run small")
    source_id = created.json()["sources"][0]["id"]
    assert (await client.delete(f"/api/sources/{source_id}")).status_code == 204
    assert (await client.get("/api/sources")).json() == {"sources": []}
    again = await client.delete(f"/api/sources/{source_id}")
    assert again.status_code == 404
    assert again.json()["error"]["code"] == "SOURCE_NOT_FOUND"


async def test_an_unsupported_file_is_refused(client: httpx.AsyncClient) -> None:
    response = await _add(client, "tool.exe", b"MZ")
    assert response.status_code == 415
    assert (await client.get("/api/sources")).json() == {"sources": []}


async def test_the_text_of_a_source_can_be_read(client: httpx.AsyncClient) -> None:
    created = await _add(client, "Notes.txt", b"jacket sizes run small")
    source_id = created.json()["sources"][0]["id"]
    detail = await client.get(f"/api/sources/{source_id}")
    assert detail.status_code == 200
    assert detail.json()["text"] == "jacket sizes run small"
    assert detail.json()["name"] == "Notes"


async def test_a_source_can_be_renamed_and_its_text_edited(
    client: httpx.AsyncClient, container: Container
) -> None:
    created = await _add(client, "Notes.txt", b"jacket sizes run small")
    source_id = created.json()["sources"][0]["id"]
    saved = await client.put(
        f"/api/sources/{source_id}",
        json={"name": "Winter jacket", "text": "winter jacket costs 99 EUR"},
    )
    assert saved.status_code == 200
    assert saved.json()["name"] == "Winter jacket"
    assert saved.json()["chars"] == len("winter jacket costs 99 EUR")
    listed = (await client.get("/api/sources")).json()["sources"][0]
    assert listed["name"] == "Winter jacket"
    used = (await _ask(client, container))["sourcesUsed"]
    assert isinstance(used, list)
    assert [item["name"] for item in used] == ["Winter jacket"]


async def test_an_empty_or_unknown_source_edit_is_refused(client: httpx.AsyncClient) -> None:
    created = await _add(client, "Notes.txt", b"jacket sizes run small")
    source_id = created.json()["sources"][0]["id"]
    empty = await client.put(f"/api/sources/{source_id}", json={"name": "Notes", "text": ""})
    assert empty.status_code == 400
    missing = await client.put(
        "/api/sources/00000000-0000-0000-0000-000000000000", json={"name": "A", "text": "b"}
    )
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "SOURCE_NOT_FOUND"


async def test_two_words_far_apart_in_a_long_source_are_not_used(
    client: httpx.AsyncClient, container: Container
) -> None:
    filler = "\n\n".join("Office plants need water and light every week. " * 12 for _ in range(30))
    text = f"Winter sale is on.\n\n{filler}\n\nThe jacket page lists sizes only.\n\n{filler}"
    await _add(client, "Big page.txt", text.encode())
    assert (await _ask(client, container))["sourcesUsed"] == []
