"""Create the database tables and load demo data.

    python -m app.seed            # create tables + demo data (skips if already seeded)
    python -m app.seed --reset    # wipe everything first
"""
import sys

from sqlalchemy import select

from .config import ADMIN_PASSWORD, ADMIN_USERNAME
from .database import Base, SessionLocal, engine
from .models import Feedback, Product, Review, Shop, ShopTemplate, User
from .schemas import ContactVisibility, DayHours, ShopSettings
from .security import hash_password
from .services import unique_slug

DEMO_SELLER_PASSWORD = "Seller@123"


def hours(open_, close, closed_days=()):
    days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
    return {d: DayHours(open=open_, close=close, closed=d in closed_days) for d in days}


TEMPLATES = [
    ("Grocery Shop", "Grocery", "Daily essentials: early opening, grid of products, phone and WhatsApp visible.",
     dict(theme="classic", primary_color="#1F6B3A", secondary_color="#F2B705", product_display_style="grid", opening_hours=hours("07:00", "22:00"))),
    ("Clothing Store", "Clothing", "Fashion and apparel with a modern look.",
     dict(theme="modern", primary_color="#7A1F4B", secondary_color="#E9B872", product_display_style="grid", opening_hours=hours("10:00", "21:30"))),
    ("Electronics Store", "Electronics", "Gadgets and accessories, bold theme with a list view.",
     dict(theme="bold", primary_color="#12355B", secondary_color="#35A7FF", product_display_style="list", opening_hours=hours("10:00", "21:00", ("sun",)))),
    ("Home & Kitchen Store", "Home & Kitchen", "Household goods and kitchenware.",
     dict(theme="classic", primary_color="#8A4B1F", secondary_color="#E8C07D", product_display_style="grid", opening_hours=hours("09:30", "20:30"))),
]

SHOPS = [
    dict(
        name="Fresh Mart", template="Grocery Shop", category="Grocery", owner_name="Lakshmi Narayanan",
        description="Neighbourhood grocery with daily-fresh staples, pulses and cooking essentials at fair prices.",
        phone="+91 98400 10001", whatsapp="+91 98400 10001", email="hello@freshmart.example",
        address="12, Usman Road, T. Nagar", city="Chennai", district="Chennai", state="Tamil Nadu", pin_code="600017",
        seller="freshmart_seller",
        products=[
            ("Basmati Rice", "Rice & Grains", 120, "kg", 250, "Long-grain aged basmati, sold loose by the kilogram."),
            ("Sunflower Oil", "Oils", 145, "litre", 120, "Refined sunflower oil for everyday cooking."),
            ("Sugar", "Staples", 48, "kg", 300, "Fine white crystal sugar."),
            ("Toor Dal", "Pulses", 110, "kg", 3, "Unpolished toor dal, cleaned and stone-free."),
            ("Aashirvaad Atta", "Flour", 65, "kg", 180, "Whole wheat atta, packed fresh."),
        ],
        reviews=[(5, "Priya", "Always fresh and the rice is great value."), (4, "Karthik", "Good prices, a bit crowded in the evenings."), (5, "Meena", "Quick service and friendly staff.")],
    ),
    dict(
        name="Style Hub", template="Clothing Store", category="Clothing", owner_name="Farhan Sheikh",
        description="Everyday and festive wear for men and women, with in-house alterations.",
        phone="+91 98400 10002", whatsapp="+91 98400 10002", email="care@stylehub.example",
        address="45, Purasawalkam High Road", city="Chennai", district="Chennai", state="Tamil Nadu", pin_code="600007",
        seller="stylehub_seller",
        products=[
            ("Men's Casual Shirt", "Men", 699, "piece", 40, "Soft cotton shirt in sizes S to XXL."),
            ("Women's Kurti", "Women", 899, "piece", 35, "Printed straight-cut kurti with three-quarter sleeves."),
            ("Denim Jeans", "Men", 1199, "piece", 25, "Regular-fit stretch denim."),
            ("Cotton T-Shirt", "Men", 399, "piece", 80, "Plain round-neck tee in 8 colours."),
            ("Traditional Dress", "Women", 1499, "piece", 12, "Festive wear with zari border."),
        ],
        reviews=[(4, "Anitha", "Nice collection and fair prices."), (5, "Rahul", "Found the perfect shirt, fitting was quick.")],
    ),
    dict(
        name="Tech World", template="Electronics Store", category="Electronics", owner_name="Suresh Babu",
        description="Computer accessories and audio gear with a 6-month replacement warranty on all items.",
        phone="+91 98400 10003", whatsapp="+91 98400 10003", email="sales@techworld.example",
        address="7, Ritchie Street, Anna Salai", city="Chennai", district="Chennai", state="Tamil Nadu", pin_code="600002",
        seller="techworld_seller",
        products=[
            ("Wireless Mouse", "Computer Accessories", 499, "piece", 60, "2.4 GHz wireless mouse with USB receiver."),
            ("Keyboard", "Computer Accessories", 799, "piece", 45, "Full-size quiet-key USB keyboard."),
            ("Bluetooth Speaker", "Audio", 1299, "piece", 18, "Portable speaker with 8-hour battery."),
            ("USB Cable", "Cables", 199, "piece", 0, "1 metre braided Type-C charging cable."),
            ("Headphones", "Audio", 999, "piece", 30, "Over-ear wired headphones with mic."),
        ],
        reviews=[(5, "Dinesh", "Genuine products, honest advice."), (4, "Sana", "Good range, prices match online."), (3, "Arun", "Cable was out of stock when I visited.")],
    ),
    dict(
        name="Home Needs", template="Home & Kitchen Store", category="Home & Kitchen", owner_name="Revathi Iyer",
        description="Kitchenware, storage and home decor for everyday living.",
        phone="+91 98400 10004", whatsapp="+91 98400 10004", email=None,
        address="88, Mount Road, Mylapore", city="Chennai", district="Chennai", state="Tamil Nadu", pin_code="600004",
        seller="homeneeds_seller",
        products=[
            ("Water Bottle", "Kitchen", 299, "piece", 70, "1 litre insulated steel bottle."),
            ("Storage Box", "Storage", 199, "piece", 90, "Airtight 2-litre plastic container."),
            ("Kitchen Set", "Kitchen", 899, "set", 20, "6-piece utensil set."),
            ("Table Lamp", "Decor", 599, "piece", 15, "LED table lamp with touch dimmer."),
            ("Wall Clock", "Decor", 449, "piece", 22, "Silent-sweep 12-inch wall clock."),
        ],
        reviews=[(5, "Gayathri", "Lovely lamp, packed well.")],
    ),
]


def maps_search(name: str, address: str, city: str, pin: str) -> str:
    from urllib.parse import quote

    return "https://www.google.com/maps/search/?api=1&query=" + quote(f"{name}, {address}, {city} {pin}")


def seed(reset: bool = False) -> None:
    if reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.scalar(select(User.id).where(User.username == ADMIN_USERNAME)):
            print("Database already seeded - nothing to do. Use --reset to start over.")
            return
        db.add(User(username=ADMIN_USERNAME, password_hash=hash_password(ADMIN_PASSWORD), role="admin"))

        templates = {}
        for name, category, desc, overrides in TEMPLATES:
            settings = ShopSettings(contact_visibility=ContactVisibility(), **overrides).model_dump()
            t = ShopTemplate(name=name, category=category, description=desc, settings=settings)
            db.add(t)
            templates[name] = t
        db.flush()

        for spec in SHOPS:
            tpl = templates[spec["template"]]
            shop = Shop(
                shop_code=f"TMP-{spec['seller']}"[:20],
                slug=unique_slug(db, spec["name"]),
                name=spec["name"], owner_name=spec["owner_name"], category=spec["category"],
                description=spec["description"], phone=spec["phone"], whatsapp=spec["whatsapp"], email=spec["email"],
                address=spec["address"], city=spec["city"], district=spec["district"], state=spec["state"], pin_code=spec["pin_code"],
                maps_url=maps_search(spec["name"], spec["address"], spec["city"], spec["pin_code"]),
                template_id=tpl.id,
                **tpl.settings,
            )
            db.add(shop)
            db.flush()
            shop.shop_code = f"TS-{shop.id:04d}"
            db.add(User(username=spec["seller"], password_hash=hash_password(DEMO_SELLER_PASSWORD), role="seller", shop_id=shop.id))
            for name, cat, price, unit, qty, desc in spec["products"]:
                db.add(Product(shop_id=shop.id, name=name, category=cat, price=price, unit=unit, quantity=qty,
                                available=qty > 0, published=True, description=desc))
            for rating, who, comment in spec["reviews"]:
                db.add(Review(shop_id=shop.id, customer_name=who, rating=rating, comment=comment, status="approved"))

        # one review waiting for moderation, and a couple of general feedback messages
        first = db.scalar(select(Shop).order_by(Shop.id))
        db.add(Review(shop_id=first.id, customer_name="Visitor", rating=2, comment="Waiting time was long. (demo pending review)", status="pending"))
        db.add(Feedback(name="Deepa", contact=None, message="Great idea to see prices of local shops in one place!", rating=5))
        db.add(Feedback(name="Anonymous", contact=None, message="Please add more shops from Adyar.", rating=4))
        db.commit()
        print("Seeded 4 shops, 20 products, 4 templates.")
        print(f"  Admin  : {ADMIN_USERNAME} / {ADMIN_PASSWORD}")
        for spec in SHOPS:
            print(f"  Seller : {spec['seller']} / {DEMO_SELLER_PASSWORD}  ({spec['name']})")
    finally:
        db.close()


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
