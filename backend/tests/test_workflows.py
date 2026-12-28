"""End-to-end API tests of the ten required workflows and the security rules.

Run from backend/:   pytest -q
Uses a temporary SQLite database, never your real tecso.db.
"""
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["UPLOAD_DIR"] = f"{_tmp}/uploads"
os.environ["TECSO_SECRET_KEY"] = "test-secret-key-that-is-long-enough-for-hs256"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.seed import seed  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


@pytest.fixture(scope="module")
def client():
    seed(reset=True)
    with TestClient(app) as c:
        yield c


def login(client, username, password):
    r = client.post("/api/auth/login", json={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture(scope="module")
def admin(client):
    return login(client, "admin", "Admin@12345")


def shop_payload(**over):
    body = {
        "name": "Green Basket", "owner_name": "Anand Kumar", "category": "Grocery",
        "description": "Organic vegetables and fruit.", "phone": "+91 98400 20001", "whatsapp": "+91 98400 20001",
        "email": "hi@greenbasket.example", "address": "3, Lake View Road, Adyar", "city": "Chennai",
        "district": "Chennai", "state": "Tamil Nadu", "pin_code": "600020",
        "maps_url": "https://www.google.com/maps/search/?api=1&query=Green+Basket+Adyar",
        "seller": {"username": "greenbasket_seller", "password": "Green@2026", "login_enabled": True},
    }
    body.update(over)
    return body


# ---------------------------------------------------------------- the 10 workflows
def test_01_seed_data_is_in_database(client):
    r = client.get("/api/public/products?limit=100")
    assert r.json()["total"] == 20
    shops = client.get("/api/public/shops").json()["items"]
    assert [s["slug"] for s in shops] == ["fresh-mart", "home-needs", "style-hub", "tech-world"]
    rice = client.get("/api/public/products?q=basmati").json()["items"][0]
    assert rice["price"] == 120 and rice["unit"] == "kg"


def test_02_admin_creates_shop_from_template_and_seller(client, admin):
    templates = client.get("/api/admin/templates", headers=admin).json()
    grocery = next(t for t in templates if t["name"] == "Grocery Shop")
    r = client.post("/api/admin/shops", headers=admin, json=shop_payload(template_id=grocery["id"]))
    assert r.status_code == 201, r.text
    shop = r.json()
    assert shop["shop_code"].startswith("TS-") and shop["slug"] == "green-basket"
    # settings came from the Grocery template, nothing else was typed in
    assert shop["primary_color"] == "#1F6B3A" and shop["opening_hours"]["mon"]["open"] == "07:00"
    assert shop["template_id"] == grocery["id"]
    # seller account is connected automatically
    assert shop["seller"]["username"] == "greenbasket_seller"
    # public page exists automatically
    assert client.get("/api/public/shops/green-basket").status_code == 200


def test_03_seller_login_and_product_flow(client):
    h = login(client, "greenbasket_seller", "Green@2026")
    me = client.get("/api/auth/me", headers=h).json()
    assert me["role"] == "seller" and me["shop"]["slug"] == "green-basket"
    # add a draft product - not public yet
    r = client.post("/api/seller/products", headers=h, json={"name": "Organic Tomato", "price": 60, "unit": "kg", "quantity": 25})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    assert r.json()["category"] == "Grocery" and r.json()["published"] is False
    assert not any(p["name"] == "Organic Tomato" for p in client.get("/api/public/products?limit=100").json()["items"])
    # upload an image, edit price and quantity, publish
    up = client.post("/api/uploads", headers=h, files={"file": ("t.png", PNG, "image/png")})
    assert up.status_code == 201
    r = client.patch(f"/api/seller/products/{pid}", headers=h, json={"price": 55.5, "quantity": 40, "image_url": up.json()["url"], "published": True})
    assert r.status_code == 200 and r.json()["price"] == 55.5
    # now visible on the public marketplace and on the shop page
    pub = client.get("/api/public/products?q=tomato").json()["items"]
    assert len(pub) == 1 and pub[0]["shop"]["slug"] == "green-basket" and pub[0]["stock_status"] == "in_stock"
    page = client.get("/api/public/shops/green-basket").json()
    assert [p["name"] for p in page["products"]] == ["Organic Tomato"]
    assert client.get(up.json()["url"]).status_code == 200
    # availability change is reflected publicly
    client.patch(f"/api/seller/products/{pid}", headers=h, json={"available": False})
    assert client.get("/api/public/products?q=tomato").json()["items"][0]["stock_status"] == "out_of_stock"


def test_04_visitor_sees_price_location_and_contact(client):
    page = client.get("/api/public/shops/fresh-mart").json()
    assert page["address"].startswith("12, Usman Road") and page["city"] == "Chennai"
    assert page["maps_url"].startswith("https://www.google.com/maps") and "google.com/maps" in page["maps_embed_url"]
    assert page["phone"] and page["whatsapp"]
    assert {p["name"]: p["price"] for p in page["products"]}["Sunflower Oil"] == 145
    filt = client.get("/api/public/products?category=Audio&city=chennai&sort=price_asc").json()["items"]
    assert [p["name"] for p in filt] == ["Headphones", "Bluetooth Speaker"]


def test_05_visitor_review_is_moderated_by_admin(client, admin):
    r = client.post("/api/public/shops/fresh-mart/reviews", json={"customer_name": "Test Visitor", "rating": 4, "comment": "<b>Nice</b> shop"})
    assert r.status_code == 201 and r.json()["status"] == "pending"
    before = client.get("/api/public/shops/fresh-mart").json()
    assert all(rv["customer_name"] != "Test Visitor" for rv in before["reviews"])  # not public yet
    pending = client.get("/api/admin/reviews?status=pending", headers=admin).json()
    rid = next(x["id"] for x in pending if x["customer_name"] == "Test Visitor")
    assert client.patch(f"/api/admin/reviews/{rid}", headers=admin, json={"status": "approved"}).status_code == 200
    after = client.get("/api/public/shops/fresh-mart").json()
    assert any(rv["customer_name"] == "Test Visitor" for rv in after["reviews"])
    assert after["review_count"] == before["review_count"] + 1
    # hide it again (spam handling)
    client.patch(f"/api/admin/reviews/{rid}", headers=admin, json={"status": "hidden"})
    assert client.get("/api/public/shops/fresh-mart").json()["review_count"] == before["review_count"]


def test_06_general_feedback_reaches_admin(client, admin):
    assert client.post("/api/public/feedback", json={"name": "Visitor", "message": "Love this marketplace", "rating": 5}).status_code == 201
    assert any(f["message"] == "Love this marketplace" for f in client.get("/api/admin/feedback", headers=admin).json())


def test_07_admin_manages_shop_activation(client, admin):
    shops = {s["slug"]: s for s in client.get("/api/admin/shops", headers=admin).json()}
    gb = shops["green-basket"]
    assert client.patch(f"/api/admin/shops/{gb['id']}/status", headers=admin, json={"status": "inactive"}).status_code == 200
    assert client.get("/api/public/shops/green-basket").status_code == 404
    assert not any(s["slug"] == "green-basket" for s in client.get("/api/public/shops").json()["items"])
    assert not any(p["shop"]["slug"] == "green-basket" for p in client.get("/api/public/products?limit=100").json()["items"])
    # seller of an inactive shop is locked out, even with an existing token
    r = client.post("/api/auth/login", json={"username": "greenbasket_seller", "password": "Green@2026"})
    assert r.status_code == 403
    client.patch(f"/api/admin/shops/{gb['id']}/status", headers=admin, json={"status": "active"})
    assert client.get("/api/public/shops/green-basket").status_code == 200


def test_08_templates_save_edit_duplicate(client, admin):
    shop = next(s for s in client.get("/api/admin/shops", headers=admin).json() if s["slug"] == "tech-world")
    r = client.post(f"/api/admin/shops/{shop['id']}/save-as-template?name=Gadget Shop", headers=admin)
    assert r.status_code == 201
    tid = r.json()["id"]
    assert r.json()["settings"]["product_display_style"] == "list"
    body = {"name": "Gadget Shop", "category": "Electronics", "description": "edited", "settings": {**r.json()["settings"], "primary_color": "#111111"}}
    assert client.put(f"/api/admin/templates/{tid}", headers=admin, json=body).json()["settings"]["primary_color"] == "#111111"
    dup = client.post(f"/api/admin/templates/{tid}/duplicate", headers=admin)
    assert dup.status_code == 201 and dup.json()["name"] == "Gadget Shop (copy)"
    assert client.post(f"/api/admin/templates/{tid}/duplicate", headers=admin).json()["name"] == "Gadget Shop (copy 2)"
    # create a shop and save its settings as a new template in one step
    r = client.post("/api/admin/shops", headers=admin, json=shop_payload(
        name="Byte Bazaar", category="Electronics", seller={"username": "byte_seller", "password": "Byte@2026"},
        template_id=tid, save_as_template="Byte Bazaar Template", primary_color="#222222"))
    assert r.status_code == 201 and r.json()["primary_color"] == "#222222"
    assert r.json()["product_display_style"] == "list"
    assert any(t["name"] == "Byte Bazaar Template" for t in client.get("/api/admin/templates", headers=admin).json())


def test_09_admin_can_reset_seller_and_disable_login(client, admin):
    seller = next(s for s in client.get("/api/admin/sellers", headers=admin).json() if s["username"] == "byte_seller")
    client.patch(f"/api/admin/sellers/{seller['id']}", headers=admin, json={"login_enabled": False})
    assert client.post("/api/auth/login", json={"username": "byte_seller", "password": "Byte@2026"}).status_code == 403
    client.patch(f"/api/admin/sellers/{seller['id']}", headers=admin, json={"login_enabled": True, "password": "NewPass@2026"})
    assert client.post("/api/auth/login", json={"username": "byte_seller", "password": "NewPass@2026"}).status_code == 200


def test_10_admin_overview(client, admin):
    o = client.get("/api/admin/overview", headers=admin).json()
    assert o["shops"]["total"] >= 6 and o["products"]["published"] >= 20 and o["sellers"] >= 6


# ---------------------------------------------------------------- security
def test_public_cannot_reach_dashboards(client):
    for url in ["/api/admin/shops", "/api/admin/overview", "/api/admin/sellers", "/api/seller/products", "/api/seller/dashboard"]:
        assert client.get(url).status_code == 401
    assert client.post("/api/admin/shops", json=shop_payload()).status_code == 401
    assert client.get("/api/admin/shops", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_there_is_no_public_registration(client):
    for path in ["/api/auth/register", "/api/register", "/api/shops", "/api/sellers", "/api/public/shops/register"]:
        assert client.post(path, json=shop_payload()).status_code in (404, 405)


def test_seller_cannot_use_admin_api(client):
    h = login(client, "freshmart_seller", "Seller@123")
    assert client.get("/api/admin/shops", headers=h).status_code == 403
    assert client.post("/api/admin/shops", headers=h, json=shop_payload(name="Hacker Shop", seller={"username": "hax_seller", "password": "Hack@2026"})).status_code == 403
    assert client.post("/api/admin/sellers", headers=h, json={"username": "x_seller1", "password": "Passw0rd!", "shop_id": 1}).status_code == 403
    assert client.patch("/api/admin/shops/2", headers=h, json={"name": "Taken Over"}).status_code == 403


def test_seller_isolation(client, admin):
    fm = login(client, "freshmart_seller", "Seller@123")
    th = login(client, "techworld_seller", "Seller@123")
    mine = client.get("/api/seller/products", headers=fm).json()
    assert len(mine) == 5 and {p["name"] for p in mine} >= {"Basmati Rice", "Sugar"}
    other = client.get("/api/seller/products", headers=th).json()[0]["id"]
    assert client.patch(f"/api/seller/products/{other}", headers=fm, json={"price": 1}).status_code == 404
    assert client.delete(f"/api/seller/products/{other}", headers=fm).status_code == 404
    # sellers cannot smuggle a shop id / ownership change into a request
    assert client.post("/api/seller/products", headers=fm, json={"name": "Sneaky", "price": 1, "shop_id": 3}).status_code == 422
    assert client.patch(f"/api/seller/products/{mine[0]['id']}", headers=fm, json={"shop_id": 3}).status_code == 422
    # sellers cannot edit shop info or ownership
    assert client.patch("/api/seller/shop", headers=fm, json={"owner_name": "Me"}).status_code == 405
    assert client.get("/api/seller/shop", headers=fm).json()["slug"] == "fresh-mart"
    assert client.get("/api/seller/reviews", headers=fm).json()["review_count"] >= 3


def test_publishing_permission_is_enforced(client, admin):
    shop = next(s for s in client.get("/api/admin/shops", headers=admin).json() if s["slug"] == "home-needs")
    client.patch(f"/api/admin/shops/{shop['id']}", headers=admin, json={"can_publish_products": False})
    h = login(client, "homeneeds_seller", "Seller@123")
    assert client.post("/api/seller/products", headers=h, json={"name": "Draft Item", "price": 10, "published": True}).status_code == 403
    assert client.post("/api/seller/products", headers=h, json={"name": "Draft Item", "price": 10}).status_code == 201
    client.patch(f"/api/admin/shops/{shop['id']}", headers=admin, json={"can_publish_products": True})


def test_validation_and_upload_safety(client, admin):
    h = login(client, "freshmart_seller", "Seller@123")
    assert client.post("/api/seller/products", headers=h, json={"name": "Bad", "price": -5}).status_code == 422
    assert client.post("/api/seller/products", headers=h, json={"name": "Bad", "price": 5, "quantity": -1}).status_code == 422
    assert client.post("/api/seller/products", headers=h, json={"name": "Bad", "price": 5, "image_url": "javascript:alert(1)"}).status_code == 422
    assert client.post("/api/uploads", headers=h, files={"file": ("x.png", b"<svg onload=alert(1)>", "image/png")}).status_code == 415
    assert client.post("/api/uploads", headers=h, files={"file": ("x.png", PNG + b"0" * (3 * 1024 * 1024), "image/png")}).status_code == 413
    assert client.post("/api/uploads", files={"file": ("x.png", PNG, "image/png")}).status_code == 401
    bad = shop_payload(name="X", pin_code="12", phone="abc", seller={"username": "a", "password": "short"})
    r = client.post("/api/admin/shops", headers=admin, json=bad)
    assert r.status_code == 422
    dup = shop_payload(name="Dup Shop", seller={"username": "freshmart_seller", "password": "Passw0rd!"})
    assert client.post("/api/admin/shops", headers=admin, json=dup).status_code == 409
    assert client.post("/api/public/shops/fresh-mart/reviews", json={"rating": 9}).status_code == 422
    assert client.post("/api/public/shops/fresh-mart/reviews", json={"rating": 5, "product_id": 99999}).status_code == 422
    # LIKE wildcards in search are treated as plain text
    assert client.get("/api/public/products?q=%25").json()["total"] == 0


def test_wrong_password_and_lockout(client):
    for _ in range(8):
        assert client.post("/api/auth/login", json={"username": "stylehub_seller", "password": "nope"}).status_code == 401
    # locked out now - even the right password is refused for a while
    assert client.post("/api/auth/login", json={"username": "stylehub_seller", "password": "Seller@123"}).status_code == 429
