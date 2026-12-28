"""Shared helpers: slugs, shop codes, template merging and JSON serialisation."""
import re
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Product, Review, Shop, User
from .schemas import ShopSettings


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "shop"


def unique_slug(db: Session, name: str, exclude_id: int | None = None) -> str:
    base = slugify(name)[:90]
    slug, n = base, 2
    while True:
        q = select(Shop.id).where(Shop.slug == slug)
        if exclude_id:
            q = q.where(Shop.id != exclude_id)
        if db.scalar(q) is None:
            return slug
        slug = f"{base}-{n}"
        n += 1


def like(col, text: str):
    esc = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return col.ilike(f"%{esc}%", escape="\\")


SETTING_KEYS = [
    "theme", "primary_color", "secondary_color", "product_display_style",
    "opening_hours", "contact_visibility", "can_publish_products", "status",
]


def settings_of_shop(shop: Shop) -> dict:
    return {k: getattr(shop, k) for k in SETTING_KEYS}


def merge_settings(template_settings: dict | None, overrides: dict) -> dict:
    """defaults <- template <- explicit values from the form."""
    base = ShopSettings().model_dump()
    base.update(template_settings or {})
    base.update({k: v for k, v in overrides.items() if v is not None})
    return ShopSettings.model_validate(base).model_dump()


def rating_stats(db: Session, shop_ids: list[int] | None = None) -> dict[int, tuple[float, int]]:
    q = (
        select(Review.shop_id, func.avg(Review.rating), func.count(Review.id))
        .where(Review.status == "approved")
        .group_by(Review.shop_id)
    )
    if shop_ids is not None:
        q = q.where(Review.shop_id.in_(shop_ids))
    return {sid: (round(float(avg), 1), cnt) for sid, avg, cnt in db.execute(q)}


def stock_status(p: Product) -> str:
    if not p.available or p.quantity <= 0:
        return "out_of_stock"
    return "low_stock" if p.quantity <= 5 else "in_stock"


def product_dict(p: Product, shop: Shop | None = None, extra: dict | None = None) -> dict:
    d = {
        "id": p.id,
        "name": p.name,
        "category": p.category,
        "description": p.description,
        "image_url": p.image_url,
        "price": float(p.price) if isinstance(p.price, Decimal) else p.price,
        "unit": p.unit,
        "quantity": p.quantity,
        "available": p.available,
        "published": p.published,
        "stock_status": stock_status(p),
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }
    if shop is not None:
        d["shop"] = {
            "slug": shop.slug, "name": shop.name, "city": shop.city,
            "primary_color": shop.primary_color, "logo_url": shop.logo_url,
        }
    if extra:
        d.update(extra)
    return d


def review_dict(r: Review, admin: bool = False) -> dict:
    d = {
        "id": r.id,
        "customer_name": r.customer_name,
        "rating": r.rating,
        "comment": r.comment,
        "product_name": r.product.name if r.product else None,
        "created_at": r.created_at.isoformat(),
    }
    if admin:
        d.update({"status": r.status, "shop_id": r.shop_id, "shop_name": r.shop.name, "shop_slug": r.shop.slug})
    return d


def admin_shop_dict(shop: Shop, stats: tuple[float, int] | None = None, product_count: int | None = None) -> dict:
    seller: User | None = shop.seller
    return {
        "id": shop.id,
        "shop_code": shop.shop_code,
        "slug": shop.slug,
        "name": shop.name,
        "owner_name": shop.owner_name,
        "category": shop.category,
        "logo_url": shop.logo_url,
        "banner_url": shop.banner_url,
        "description": shop.description,
        "phone": shop.phone,
        "whatsapp": shop.whatsapp,
        "email": shop.email,
        "address": shop.address,
        "city": shop.city,
        "district": shop.district,
        "state": shop.state,
        "pin_code": shop.pin_code,
        "maps_url": shop.maps_url,
        "theme": shop.theme,
        "primary_color": shop.primary_color,
        "secondary_color": shop.secondary_color,
        "product_display_style": shop.product_display_style,
        "opening_hours": shop.opening_hours,
        "contact_visibility": shop.contact_visibility,
        "status": shop.status,
        "can_publish_products": shop.can_publish_products,
        "template_id": shop.template_id,
        "created_at": shop.created_at.isoformat(),
        "public_url": f"/shops/{shop.slug}",
        "seller": (
            {"id": seller.id, "username": seller.username, "login_enabled": seller.login_enabled}
            if seller else None
        ),
        "avg_rating": stats[0] if stats else 0,
        "review_count": stats[1] if stats else 0,
        "product_count": product_count,
    }


def template_dict(t) -> dict:
    return {
        "id": t.id, "name": t.name, "category": t.category,
        "description": t.description, "settings": t.settings,
        "updated_at": t.updated_at.isoformat() if t.updated_at else None,
    }
