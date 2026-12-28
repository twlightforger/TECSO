"""Admin-only API. Every route depends on require_admin (checked on the server, not just the UI)."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..deps import require_admin
from ..models import Feedback, Product, Review, Shop, ShopTemplate, User
from ..schemas import (
    AdminProductUpdate, ReviewStatusIn, SellerCreate, SellerUpdate, ShopCreate,
    ShopSettings, ShopUpdate, StatusIn, TemplateIn,
)
from ..security import hash_password
from ..services import (
    SETTING_KEYS, admin_shop_dict, like, merge_settings, product_dict, rating_stats,
    review_dict, settings_of_shop, template_dict, unique_slug,
)

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


def _get_shop(db: Session, shop_id: int) -> Shop:
    shop = db.get(Shop, shop_id)
    if shop is None:
        raise HTTPException(404, "Shop not found.")
    return shop


def _username_free(db: Session, username: str) -> None:
    if db.scalar(select(User.id).where(User.username == username)):
        raise HTTPException(409, "That username is already taken.")


# ------------------------------------------------------------------ overview
@router.get("/overview")
def overview(db: Session = Depends(get_db)):
    def count(model, *where):
        return db.scalar(select(func.count(model.id)).where(*where)) or 0

    stats = rating_stats(db)
    approved = count(Review, Review.status == "approved")
    avg_all = db.scalar(select(func.avg(Review.rating)).where(Review.status == "approved"))
    by_cat = [
        {"category": c, "shops": n}
        for c, n in db.execute(select(Shop.category, func.count(Shop.id)).group_by(Shop.category).order_by(func.count(Shop.id).desc()))
    ]
    top = []
    for s in db.scalars(select(Shop).where(Shop.status == "active")).all():
        avg, cnt = stats.get(s.id, (0, 0))
        if cnt:
            top.append({"id": s.id, "name": s.name, "slug": s.slug, "avg_rating": avg, "review_count": cnt})
    top.sort(key=lambda x: (-x["avg_rating"], -x["review_count"]))
    recent = db.scalars(select(Review).options(joinedload(Review.shop), joinedload(Review.product)).order_by(Review.created_at.desc()).limit(6)).all()
    return {
        "shops": {"total": count(Shop), "active": count(Shop, Shop.status == "active"), "inactive": count(Shop, Shop.status == "inactive")},
        "sellers": count(User, User.role == "seller"),
        "products": {"total": count(Product), "published": count(Product, Product.published.is_(True)), "out_of_stock": count(Product, (Product.quantity <= 0) | (Product.available.is_(False)))},
        "reviews": {"total": count(Review), "pending": count(Review, Review.status == "pending"), "approved": approved, "hidden": count(Review, Review.status == "hidden")},
        "feedback": count(Feedback),
        "templates": count(ShopTemplate),
        "avg_rating": round(float(avg_all), 1) if avg_all else 0,
        "categories": by_cat,
        "top_shops": top[:5],
        "recent_reviews": [review_dict(r, admin=True) for r in recent],
    }


# ------------------------------------------------------------------ shops
@router.get("/shops")
def list_shops(
    q: str | None = Query(None, max_length=80),
    status: str | None = Query(None, pattern="^(active|inactive)$"),
    category: str | None = Query(None, max_length=60),
    db: Session = Depends(get_db),
):
    stmt = select(Shop).options(joinedload(Shop.seller)).order_by(Shop.id)
    if q:
        stmt = stmt.where(like(Shop.name, q) | like(Shop.owner_name, q) | like(Shop.shop_code, q) | like(Shop.city, q))
    if status:
        stmt = stmt.where(Shop.status == status)
    if category:
        stmt = stmt.where(func.lower(Shop.category) == category.lower())
    shops = db.scalars(stmt).unique().all()
    stats = rating_stats(db)
    counts = dict(db.execute(select(Product.shop_id, func.count(Product.id)).group_by(Product.shop_id)).all())
    return [admin_shop_dict(s, stats.get(s.id), counts.get(s.id, 0)) for s in shops]


@router.get("/shops/{shop_id}")
def get_shop(shop_id: int, db: Session = Depends(get_db)):
    shop = _get_shop(db, shop_id)
    count = db.scalar(select(func.count(Product.id)).where(Product.shop_id == shop.id)) or 0
    return admin_shop_dict(shop, rating_stats(db, [shop.id]).get(shop.id), count)


@router.get("/shops/{shop_id}/config")
def shop_config(shop_id: int, db: Session = Depends(get_db)):
    """The reusable part of a shop (category + appearance + settings) - used to duplicate a shop."""
    shop = _get_shop(db, shop_id)
    return {"category": shop.category, "settings": settings_of_shop(shop)}


@router.post("/shops", status_code=201)
def create_shop(body: ShopCreate, db: Session = Depends(get_db)):
    template = None
    if body.template_id is not None:
        template = db.get(ShopTemplate, body.template_id)
        if template is None:
            raise HTTPException(422, "Template not found.")
    _username_free(db, body.seller.username)
    if body.save_as_template and db.scalar(select(ShopTemplate.id).where(func.lower(ShopTemplate.name) == body.save_as_template.lower())):
        raise HTTPException(409, "A template with that name already exists.")

    # Values left empty in the form fall back to the template, then to the defaults.
    overrides = body.model_dump(include=set(SETTING_KEYS))
    settings = merge_settings(template.settings if template else None, overrides)

    fields = body.model_dump(exclude={"seller", "template_id", "save_as_template", *SETTING_KEYS})
    shop = Shop(
        # unique placeholder until the database id exists; replaced right after the flush
        shop_code="TMP-" + uuid.uuid4().hex[:12],
        slug=unique_slug(db, body.name),
        template_id=template.id if template else None,
        **fields,
        **settings,
    )
    db.add(shop)
    db.flush()
    shop.shop_code = f"TS-{shop.id:04d}"
    # The seller account is created and connected to this shop in the same transaction.
    db.add(User(
        username=body.seller.username,
        password_hash=hash_password(body.seller.password),
        role="seller",
        login_enabled=body.seller.login_enabled,
        shop_id=shop.id,
    ))
    if body.save_as_template:
        db.add(ShopTemplate(name=body.save_as_template, category=body.category, settings=settings))
    db.commit()
    db.refresh(shop)
    return admin_shop_dict(shop, None, 0)


@router.patch("/shops/{shop_id}")
def update_shop(shop_id: int, body: ShopUpdate, db: Session = Depends(get_db)):
    shop = _get_shop(db, shop_id)
    data = body.model_dump(exclude_unset=True)
    for key in ("opening_hours", "contact_visibility"):
        if key in data and data[key] is None:
            data.pop(key)
    renamed = "name" in data and data["name"] and data["name"] != shop.name
    for k, v in data.items():
        setattr(shop, k, v)
    if renamed:
        shop.slug = unique_slug(db, shop.name, exclude_id=shop.id)  # public URL follows the name
    db.commit()
    db.refresh(shop)
    return admin_shop_dict(shop, rating_stats(db, [shop.id]).get(shop.id), db.scalar(select(func.count(Product.id)).where(Product.shop_id == shop.id)))


@router.patch("/shops/{shop_id}/status")
def set_shop_status(shop_id: int, body: StatusIn, db: Session = Depends(get_db)):
    """Deactivating hides the shop and its products from the public and blocks seller access."""
    shop = _get_shop(db, shop_id)
    shop.status = body.status
    db.commit()
    return {"id": shop.id, "status": shop.status}


@router.delete("/shops/{shop_id}", status_code=204)
def delete_shop(shop_id: int, db: Session = Depends(get_db)):
    shop = _get_shop(db, shop_id)
    db.delete(shop)  # cascades to seller account, products and reviews
    db.commit()


@router.post("/shops/{shop_id}/save-as-template", status_code=201)
def save_shop_as_template(shop_id: int, name: str = Query(min_length=2, max_length=80), db: Session = Depends(get_db)):
    shop = _get_shop(db, shop_id)
    if db.scalar(select(ShopTemplate.id).where(func.lower(ShopTemplate.name) == name.lower())):
        raise HTTPException(409, "A template with that name already exists.")
    t = ShopTemplate(name=name.strip(), category=shop.category, settings=settings_of_shop(shop))
    db.add(t)
    db.commit()
    return template_dict(t)


# ------------------------------------------------------------------ templates
@router.get("/templates")
def list_templates(db: Session = Depends(get_db)):
    shops_per = dict(db.execute(select(Shop.template_id, func.count(Shop.id)).where(Shop.template_id.is_not(None)).group_by(Shop.template_id)).all())
    return [{**template_dict(t), "shops_using": shops_per.get(t.id, 0)} for t in db.scalars(select(ShopTemplate).order_by(ShopTemplate.name))]


def _template_name_free(db: Session, name: str, exclude: int | None = None):
    q = select(ShopTemplate.id).where(func.lower(ShopTemplate.name) == name.lower())
    if exclude:
        q = q.where(ShopTemplate.id != exclude)
    if db.scalar(q):
        raise HTTPException(409, "A template with that name already exists.")


@router.post("/templates", status_code=201)
def create_template(body: TemplateIn, db: Session = Depends(get_db)):
    _template_name_free(db, body.name)
    t = ShopTemplate(name=body.name, category=body.category, description=body.description, settings=body.settings.model_dump())
    db.add(t)
    db.commit()
    return template_dict(t)


@router.put("/templates/{template_id}")
def update_template(template_id: int, body: TemplateIn, db: Session = Depends(get_db)):
    t = db.get(ShopTemplate, template_id)
    if t is None:
        raise HTTPException(404, "Template not found.")
    _template_name_free(db, body.name, exclude=t.id)
    t.name, t.category, t.description = body.name, body.category, body.description
    t.settings = body.settings.model_dump()  # existing shops keep their own settings
    db.commit()
    return template_dict(t)


@router.post("/templates/{template_id}/duplicate", status_code=201)
def duplicate_template(template_id: int, db: Session = Depends(get_db)):
    t = db.get(ShopTemplate, template_id)
    if t is None:
        raise HTTPException(404, "Template not found.")
    name, n = f"{t.name} (copy)", 2
    while db.scalar(select(ShopTemplate.id).where(func.lower(ShopTemplate.name) == name.lower())):
        name, n = f"{t.name} (copy {n})", n + 1
    copy = ShopTemplate(name=name, category=t.category, description=t.description, settings=dict(t.settings))
    db.add(copy)
    db.commit()
    return template_dict(copy)


@router.delete("/templates/{template_id}", status_code=204)
def delete_template(template_id: int, db: Session = Depends(get_db)):
    t = db.get(ShopTemplate, template_id)
    if t is None:
        raise HTTPException(404, "Template not found.")
    db.delete(t)  # shops keep their settings; their template link is cleared
    db.commit()


# ------------------------------------------------------------------ sellers
def _seller_dict(u: User) -> dict:
    return {
        "id": u.id, "username": u.username, "login_enabled": u.login_enabled,
        "shop": {"id": u.shop.id, "name": u.shop.name, "shop_code": u.shop.shop_code, "status": u.shop.status} if u.shop else None,
        "last_login": u.last_login.isoformat() if u.last_login else None,
        "created_at": u.created_at.isoformat(),
    }


@router.get("/sellers")
def list_sellers(db: Session = Depends(get_db)):
    users = db.scalars(select(User).options(joinedload(User.shop)).where(User.role == "seller").order_by(User.id)).unique().all()
    return [_seller_dict(u) for u in users]


@router.post("/sellers", status_code=201)
def create_seller(body: SellerCreate, db: Session = Depends(get_db)):
    """Create a seller account for a shop that has none (e.g. after the previous account was removed)."""
    shop = _get_shop(db, body.shop_id)
    if shop.seller is not None:
        raise HTTPException(409, "This shop already has a seller account.")
    _username_free(db, body.username)
    u = User(username=body.username, password_hash=hash_password(body.password), role="seller", login_enabled=body.login_enabled, shop_id=shop.id)
    db.add(u)
    db.commit()
    db.refresh(u)
    return _seller_dict(u)


@router.patch("/sellers/{user_id}")
def update_seller(user_id: int, body: SellerUpdate, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if u is None or u.role != "seller":
        raise HTTPException(404, "Seller not found.")
    if body.login_enabled is not None:
        u.login_enabled = body.login_enabled
    if body.password:
        u.password_hash = hash_password(body.password)
    db.commit()
    return _seller_dict(u)


@router.delete("/sellers/{user_id}", status_code=204)
def delete_seller(user_id: int, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if u is None or u.role != "seller":
        raise HTTPException(404, "Seller not found.")
    db.delete(u)
    db.commit()


# ------------------------------------------------------------------ products
@router.get("/products")
def list_products(
    q: str | None = Query(None, max_length=80),
    shop_id: int | None = None,
    published: bool | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(Product).options(joinedload(Product.shop)).order_by(Product.shop_id, Product.name)
    if q:
        stmt = stmt.where(like(Product.name, q) | like(Product.category, q))
    if shop_id:
        stmt = stmt.where(Product.shop_id == shop_id)
    if published is not None:
        stmt = stmt.where(Product.published.is_(published))
    return [
        product_dict(p, p.shop, {"shop_id": p.shop_id, "shop_name": p.shop.name}) for p in db.scalars(stmt).unique().all()
    ]


@router.patch("/products/{product_id}")
def update_product(product_id: int, body: AdminProductUpdate, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if p is None:
        raise HTTPException(404, "Product not found.")
    for k, v in body.model_dump(exclude_unset=True).items():
        if v is not None:
            setattr(p, k, v)
    db.commit()
    return product_dict(p)


@router.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if p is None:
        raise HTTPException(404, "Product not found.")
    db.delete(p)
    db.commit()


# ------------------------------------------------------------------ reviews & feedback
@router.get("/reviews")
def list_reviews(
    status: str | None = Query(None, pattern="^(pending|approved|hidden)$"),
    shop_id: int | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(Review).options(joinedload(Review.shop), joinedload(Review.product)).order_by(Review.created_at.desc())
    if status:
        stmt = stmt.where(Review.status == status)
    if shop_id:
        stmt = stmt.where(Review.shop_id == shop_id)
    return [review_dict(r, admin=True) for r in db.scalars(stmt).unique().all()]


@router.patch("/reviews/{review_id}")
def set_review_status(review_id: int, body: ReviewStatusIn, db: Session = Depends(get_db)):
    r = db.get(Review, review_id)
    if r is None:
        raise HTTPException(404, "Review not found.")
    r.status = body.status
    db.commit()
    return review_dict(r, admin=True)


@router.delete("/reviews/{review_id}", status_code=204)
def delete_review(review_id: int, db: Session = Depends(get_db)):
    r = db.get(Review, review_id)
    if r is None:
        raise HTTPException(404, "Review not found.")
    db.delete(r)
    db.commit()


@router.get("/feedback")
def list_feedback(db: Session = Depends(get_db)):
    return [
        {"id": f.id, "name": f.name, "contact": f.contact, "message": f.message, "rating": f.rating, "created_at": f.created_at.isoformat()}
        for f in db.scalars(select(Feedback).order_by(Feedback.created_at.desc()))
    ]


@router.delete("/feedback/{feedback_id}", status_code=204)
def delete_feedback(feedback_id: int, db: Session = Depends(get_db)):
    f = db.get(Feedback, feedback_id)
    if f is None:
        raise HTTPException(404, "Feedback not found.")
    db.delete(f)
    db.commit()
