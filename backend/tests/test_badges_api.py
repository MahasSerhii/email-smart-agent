import httpx


async def test_system_badges_are_shown_until_hidden(client: httpx.AsyncClient) -> None:
    assert (await client.get("/api/badge-settings")).json() == {"hidden": []}
    saved = await client.put(
        "/api/badge-settings",
        json={"hidden": ["urgency_low", "run_completed", "urgency_low"]},
    )
    assert saved.status_code == 200
    assert saved.json() == {"hidden": ["run_completed", "urgency_low"]}
    assert (await client.get("/api/badge-settings")).json() == saved.json()
    cleared = await client.put("/api/badge-settings", json={"hidden": []})
    assert cleared.json() == {"hidden": []}


async def test_an_unknown_badge_is_rejected(client: httpx.AsyncClient) -> None:
    response = await client.put("/api/badge-settings", json={"hidden": ["nope"]})
    assert response.status_code == 400


async def test_labels_can_be_hidden_in_the_sidebar_and_in_the_list(
    client: httpx.AsyncClient,
) -> None:
    created = (await client.post("/api/labels", json={"name": "VIP", "color": "red"})).json()
    assert created["showInSidebar"] is True
    assert created["showInList"] is True
    hidden = await client.patch(
        f"/api/labels/{created['id']}", json={"showInSidebar": False, "showInList": False}
    )
    assert hidden.json()["showInSidebar"] is False
    assert hidden.json()["showInList"] is False
    renamed = await client.patch(f"/api/labels/{created['id']}", json={"name": "Very VIP"})
    assert renamed.json()["showInSidebar"] is False
    assert renamed.json()["name"] == "Very VIP"


async def test_a_label_can_be_created_hidden(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/api/labels", json={"name": "Quiet", "showInSidebar": False, "showInList": True}
    )
    assert created.json()["showInSidebar"] is False
    assert created.json()["showInList"] is True
