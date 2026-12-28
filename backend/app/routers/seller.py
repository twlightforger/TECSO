"""Seller API. Every query is filtered by the logged-in seller's own shop_id.

A seller never sends a shop id: it always comes from the authenticated account, so a seller
cannot read or change another shop's data. Other shops' product ids simply return 404.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..deps import require_seller
from ..models import Product, Review, User
from ..schemas import ProductIn, ProductUpdate
from ..services import admin_shop_dict, product_dict, rating_stats, review_dict

router = APIRouter(prefix="/api/seller", tags=["seller"])


def _own_product(db: Session, user: User, product_id: int) -> Product:
    p = db.scalar(select(Product).where(Product.id == product_id, Product.shop_id == user.shop_id))
    if p is None:
        raise HTTPException(404, "Product not found.")
    return p


def _check_publish(user: User, wants_publish: bool) -> None:
    if wants_publish and not user.shop.can_publish_products:
        raise HTTPException(403, "Publishing is turned off for your shop. Ask TECSO admin to enable it.")


@router.get("/shop")
def my_shop(user: User = Depends(require_seller), db: Session = Depends(get_db)):
    shop = user.shop
    data = admin_shop_dict(shop, rating_stats(db, [shop.id]).get(shop.id))
    data.pop("seller", None)
    data.pop("template_id", None)
    return data


@router.get("/dashboard")
def dashboard(user: User = Depends(require_seller), db: Session = Depends(get_db)):
    sid = user.shop_id

    def pc(*where):
        return db.scalar(select(func.count(Product.id)).where(Product.shop_id == sid, *where)) or 0

    avg, cnt = rating_stats(db, [sid]).get(sid, (0, 0))
    pending = db.scalar(select(func.count(Review.id)).where(Review.shop_id == sid, Review.status == "pending")) or 0
    low = db.scalars(
        select(Product).where(Product.shop_id == sid, Product.available.is_(True), Product.quantity <= 5).order_by(Product.quantity).limit(5)
    ).all()
    recent = db.scalars(
        select(Review).options(joinedload(Review.product)).where(Review.shop_id == sid, Review.status == "approved").order_by(Review.created_at.desc()).limit(3)
    ).all()
    return {
        "shop": {"name": user.shop.name, "slug": user.shop.slug, "shop_code": user.shop.shop_code, "can_publish_products": user.shop.can_publish_products},
        "products": {"total": pc(), "published": pc(Product.published.is_(True)), "drafts": pc(Product.published.is_(False)), "out_of_stock": pc((Product.quantity <= 0) | (Product.available.is_(False)))},
        "avg_rating": avg,
        "review_count": cnt,
        "pending_reviews": pending,
        "low_stock": [product_dict(p) for p in low],
        "recent_reviews": [review_dict(r) for r in recent],
    }


@router.get("/products")
def list_products(user: User = Depends(require_seller), db: Session = Depends(get_db)):
    rows = db.scalars(select(Product).where(Product.shop_id == user.shop_id).order_by(Product.name)).all()
    return [product_dict(p) for p in rows]


@router.post("/products", status_code=201)
def create_product(body: ProductIn, user: User = Depends(require_seller), db: Session = Depends(get_db)):
    _check_publish(user, body.published)
    data = body.model_dump()
    data["category"] = data["category"] or user.shop.category
    p = Product(shop_id=user.shop_id, **data)
    db.add(p)
    db.commit()
    db.refresh(p)
    return product_dict(p)


@router.patch("/products/{product_id}")
def update_product(product_id: int, body: ProductUpdate, user: User = Depends(require_seller), db: Session = Depends(get_db)):
    p = _own_product(db, user, product_id)
    data = body.model_dump(exclude_unset=True)
    for required in ("name", "price", "unit", "quantity", "available", "published", "category"):
        if required in data and data[required] is None:
            data.pop(required)
    if data.get("published") and not p.published:
        _check_publish(user, True)
    for k, v in data.items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return product_dict(p)


@router.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int, user: User = Depends(require_seller), db: Session = Depends(get_db)):
    db.delete(_own_product(db, user, product_id))
    db.commit()


@router.get("/reviews")
def my_reviews(user: User = Depends(require_seller), db: Session = Depends(get_db)):
    """Sellers see approved reviews only; moderation stays with the admin."""
    rows = db.scalars(
        select(Review).options(joinedload(Review.product)).where(Review.shop_id == user.shop_id, Review.status == "approved").order_by(Review.created_at.desc())
    ).unique().all()
    avg, cnt = rating_stats(db, [user.shop_id]).get(user.shop_id, (0, 0))
    return {"avg_rating": avg, "review_count": cnt, "items": [review_dict(r) for r in rows]}
