import httpx

from email_agent.container import Container
from tests.test_reference_urls_api import Pages, api, pages

__all__ = ["api", "pages"]

POLICY_URL = "https://shop.example.com/policy"


async def test_a_web_page_becomes_an_editable_source(
    api: tuple[httpx.AsyncClient, Container], pages: Pages
) -> None:
    client, _ = api
    added = await client.post("/api/sources/url", json={"url": POLICY_URL})
    assert added.status_code == 201
    source = added.json()
    assert source["kind"] == "webpage"
    assert source["name"] == "Returns"
    assert source["filename"] == POLICY_URL
    assert source["chars"] > 0
    detail = (await client.get(f"/api/sources/{source['id']}")).json()
    assert "Returns are accepted within 30 days." in detail["text"]
    saved = await client.put(
        f"/api/sources/{source['id']}",
        json={"name": "Return policy", "text": "Returns are accepted within 14 days."},
    )
    assert saved.json()["text"] == "Returns are accepted within 14 days."
    assert pages.requests[0].headers["user-agent"].startswith("EmailReplyAgent")


async def test_a_page_that_cannot_be_read_is_refused(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    response = await client.post("/api/sources/url", json={"url": "https://shop.example.com/nope"})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "SOURCE_PAGE_UNREADABLE"
    assert (await client.get("/api/sources")).json() == {"sources": []}


async def test_a_file_that_is_not_a_page_is_refused(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    response = await client.post(
        "/api/sources/url", json={"url": "https://shop.example.com/file.pdf"}
    )
    assert response.status_code == 422


async def test_only_http_addresses_are_accepted(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    response = await client.post("/api/sources/url", json={"url": "file:///etc/passwd"})
    assert response.status_code == 400


async def test_a_page_that_redirects_with_a_meta_tag_is_followed(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    added = await client.post("/api/sources/url", json={"url": "https://shop.example.com/stub"})
    assert added.status_code == 201
    detail = (await client.get(f"/api/sources/{added.json()['id']}")).json()
    assert "Returns are accepted within 30 days." in detail["text"]


async def test_a_url_without_a_scheme_gets_https(
    api: tuple[httpx.AsyncClient, Container], pages: Pages
) -> None:
    client, _ = api
    added = await client.post("/api/sources/url", json={"url": "shop.example.com/policy"})
    assert added.status_code == 201
    assert added.json()["filename"] == POLICY_URL
    assert pages.requests[0].url.scheme == "https"


async def test_pages_linked_on_the_same_site_are_added_to_the_source(
    api: tuple[httpx.AsyncClient, Container], pages: Pages
) -> None:
    client, _ = api
    added = await client.post("/api/sources/url", json={"url": "https://shop.example.com/home"})
    detail = (await client.get(f"/api/sources/{added.json()['id']}")).json()
    assert "Welcome to the shop." in detail["text"]
    assert "## /policy" in detail["text"]
    assert "Returns are accepted within 30 days." in detail["text"]
    hosts = {request.url.host for request in pages.requests}
    assert hosts == {"shop.example.com"}
    assert all(request.url.path != "/file.pdf" for request in pages.requests)


async def test_a_page_larger_than_an_api_reply_is_read_to_the_end(
    api: tuple[httpx.AsyncClient, Container],
) -> None:
    client, _ = api
    added = await client.post("/api/sources/url", json={"url": "https://shop.example.com/long"})
    detail = (await client.get(f"/api/sources/{added.json()['id']}")).json()
    assert "Final fact at the end." in detail["text"]
