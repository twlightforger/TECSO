"""Public marketplace API. No login. Only active shops and published products are visible."""
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from .. import ratelimit
from ..config import AUTO_APPROVE_REVIEWS
from ..database import get_db
from ..models import Feedback, Product, Review, Shop
from ..schemas import FeedbackIn, ReviewIn
from ..services import like, product_dict, rating_stats, review_dict

router = APIRouter(prefix="/api/public", tags=["public"])

MAPS_EMBED = "https://www.google.com/maps?output=embed&q="


def _visible(shop: Shop) -> dict:
    """Public representation of a shop, honouring the shop's contact visibility settings."""
    cv = shop.contact_visibility or {}
    show_addr = cv.get("show_address", True)
    place = ", ".join(x for x in [shop.address if show_addr else None, shop.city, shop.district, shop.state, shop.pin_code if show_addr else None] if x)
    from urllib.parse import quote

    return {
        "shop_code": shop.shop_code,
        "slug": shop.slug,
        "name": shop.name,
        "category": shop.category,
        "logo_url": shop.logo_url,
        "banner_url": shop.banner_url,
        "description": shop.description,
        "owner_name": shop.owner_name,
        "city": shop.city,
        "district": shop.district,
        "state": shop.state,
        "address": shop.address if show_addr else None,
        "pin_code": shop.pin_code if show_addr else None,
        "maps_url": shop.maps_url,
        "maps_embed_url": MAPS_EMBED + quote(f"{shop.name}, {place}"),
        "phone": shop.phone if cv.get("show_phone", True) else None,
        "whatsapp": shop.whatsapp if cv.get("show_whatsapp", True) else None,
        "email": shop.email if cv.get("show_email", False) else None,
        "theme": shop.theme,
        "primary_color": shop.primary_color,
        "secondary_color": shop.secondary_color,
        "product_display_style": shop.product_display_style,
        "opening_hours": shop.opening_hours,
    }


def _active_shop(db: Session, slug: str) -> Shop:
    shop = db.scalar(select(Shop).where(Shop.slug == slug, Shop.status == "active"))
    if shop is None:
        raise HTTPException(404, "Shop not found.")
    return shop


@router.get("/filters")
def filters(db: Session = Depends(get_db)):
    cats = db.scalars(select(Shop.category).where(Shop.status == "active").distinct().order_by(Shop.category)).all()
    cities = db.scalars(select(Shop.city).where(Shop.status == "active").distinct().order_by(Shop.city)).all()
    pcats = db.execute(
        select(Product.category).join(Shop).where(Shop.status == "active", Product.published.is_(True)).distinct().order_by(Product.category)
    ).scalars().all()
    return {"shop_categories": cats, "cities": cities, "product_categories": pcats}


@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    shops = db.scalar(select(func.count(Shop.id)).where(Shop.status == "active")) or 0
    products = db.scalar(
        select(func.count(Product.id)).join(Shop).where(Shop.status == "active", Product.published.is_(True))
    ) or 0
    return {"shops": shops, "products": products}


@router.get("/shops")
def list_shops(
    q: str | None = Query(None, max_length=80),
    category: str | None = Query(None, max_length=60),
    city: str | None = Query(None, max_length=80),
    sort: str = Query("name", pattern="^(name|rating|newest)$"),
    limit: int = Query(24, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = select(Shop).where(Shop.status == "active")
    if q:
        stmt = stmt.where(
            like(Shop.name, q) | like(Shop.category, q) | like(Shop.city, q) | like(Shop.description, q)
        )
    if category:
        stmt = stmt.where(func.lower(Shop.category) == category.lower())
    if city:
        stmt = stmt.where(func.lower(Shop.city) == city.lower())
    shops = db.scalars(stmt).all()
    stats = rating_stats(db, [s.id for s in shops])
    counts = dict(
        db.execute(
            select(Product.shop_id, func.count(Product.id)).where(Product.published.is_(True)).group_by(Product.shop_id)
        ).all()
    )
    items = []
    for s in shops:
        avg, cnt = stats.get(s.id, (0, 0))
        items.append({**_visible(s), "avg_rating": avg, "review_count": cnt, "product_count": counts.get(s.id, 0), "_id": s.id})
    if sort == "rating":
        items.sort(key=lambda x: (-x["avg_rating"], -x["review_count"], x["name"]))
    elif sort == "newest":
        items.sort(key=lambda x: -x["_id"])
    else:
        items.sort(key=lambda x: x["name"].lower())
    total = len(items)
    page = items[offset : offset + limit]
    for i in page:
        i.pop("_id")
    return {"total": total, "items": page}


@router.get("/shops/{slug}")
def shop_detail(slug: str, db: Session = Depends(get_db)):
    shop = _active_shop(db, slug)
    stats = rating_stats(db, [shop.id]).get(shop.id, (0, 0))
    products = db.scalars(
        select(Product).where(Product.shop_id == shop.id, Product.published.is_(True)).order_by(Product.name)
    ).all()
    reviews = db.scalars(
        select(Review)
        .options(joinedload(Review.product))
        .where(Review.shop_id == shop.id, Review.status == "approved")
        .order_by(Review.created_at.desc())
        .limit(50)
    ).all()
    dist = {i: 0 for i in range(1, 6)}
    for rating, cnt in db.execute(
        select(Review.rating, func.count(Review.id)).where(Review.shop_id == shop.id, Review.status == "approved").group_by(Review.rating)
    ):
        dist[rating] = cnt
    return {
        **_visible(shop),
        "avg_rating": stats[0],
        "review_count": stats[1],
        "rating_distribution": dist,
        "products": [product_dict(p) for p in products],
        "reviews": [review_dict(r) for r in reviews],
    }


@router.get("/products")
def list_products(
    q: str | None = Query(None, max_length=80),
    category: str | None = Query(None, max_length=60),
    city: str | None = Query(None, max_length=80),
    shop: str | None = Query(None, max_length=100),
    in_stock: bool = False,
    sort: str = Query("newest", pattern="^(newest|price_asc|price_desc|name)$"),
    limit: int = Query(24, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Product)
        .join(Shop, Product.shop_id == Shop.id)
        .options(joinedload(Product.shop))
        .where(Shop.status == "active", Product.published.is_(True))
    )
    if q:
        stmt = stmt.where(like(Product.name, q) | like(Product.category, q) | like(Product.description, q) | like(Shop.name, q))
    if category:
        stmt = stmt.where(func.lower(Product.category) == category.lower())
    if city:
        stmt = stmt.where(func.lower(Shop.city) == city.lower())
    if shop:
        stmt = stmt.where(Shop.slug == shop)
    if in_stock:
        stmt = stmt.where(Product.available.is_(True), Product.quantity > 0)
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    order = {
        "price_asc": (Product.price.asc(), Product.name.asc()),
        "price_desc": (Product.price.desc(), Product.name.asc()),
        "name": (Product.name.asc(),),
        "newest": (Product.id.desc(),),
    }[sort]
    rows = db.scalars(stmt.order_by(*order).limit(limit).offset(offset)).unique().all()

    # Price comparison: how many shops sell an item with the same name, and is this the cheapest?
    names = {p.name.lower() for p in rows}
    compare: dict[str, tuple[float, int]] = {}
    if names:
        for nm, mn, cnt in db.execute(
            select(func.lower(Product.name), func.min(Product.price), func.count(func.distinct(Product.shop_id)))
            .join(Shop, Product.shop_id == Shop.id)
            .where(Shop.status == "active", Product.published.is_(True), Product.available.is_(True), Product.quantity > 0, func.lower(Product.name).in_(names))
            .group_by(func.lower(Product.name))
        ):
            compare[nm] = (float(mn), cnt)
    items = []
    for p in rows:
        mn, cnt = compare.get(p.name.lower(), (float(p.price), 1))
        items.append(
            product_dict(p, p.shop, {"compare_shops": cnt, "is_lowest": cnt > 1 and float(p.price) == mn and p.available and p.quantity > 0})
        )
    return {"total": total, "items": items}


@router.post("/shops/{slug}/reviews", status_code=201)
def submit_review(slug: str, body: ReviewIn, request: Request, db: Session = Depends(get_db)):
    shop = _active_shop(db, slug)
    ip = request.client.host if request.client else "-"
    ratelimit.hit(f"review:{ip}:{shop.id}", 5, 3600, "You've sent several reviews already. Please try again later.")
    product = None
    if body.product_id is not None:
        product = db.scalar(select(Product).where(Product.id == body.product_id, Product.shop_id == shop.id))
        if product is None:
            raise HTTPException(422, "That product does not belong to this shop.")
    review = Review(
        shop_id=shop.id,
        product_id=product.id if product else None,
        customer_name=(body.customer_name or "Anonymous")[:80],
        rating=body.rating,
        comment=body.comment or None,
        status="approved" if AUTO_APPROVE_REVIEWS else "pending",
    )
    db.add(review)
    db.commit()
    return {
        "id": review.id,
        "status": review.status,
        "message": "Thank you! Your review is published." if AUTO_APPROVE_REVIEWS else "Thank you! Your review will appear after TECSO checks it.",
    }


@router.post("/feedback", status_code=201)
def submit_feedback(body: FeedbackIn, request: Request, db: Session = Depends(get_db)):
    ip = request.client.host if request.client else "-"
    ratelimit.hit(f"feedback:{ip}", 5, 3600, "You've sent several messages already. Please try again later.")
    db.add(Feedback(name=body.name or "Anonymous", contact=body.contact or None, message=body.message, rating=body.rating))
    db.commit()
    return {"message": "Thank you for your feedback."}
