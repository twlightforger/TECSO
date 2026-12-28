"""Request schemas. Every input model forbids unknown fields (no mass-assignment)."""
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
PHONE = re.compile(r"^\+?[0-9 \-]{7,16}$")
USERNAME = re.compile(r"^[a-zA-Z0-9_.-]{3,40}$")
TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
PIN = re.compile(r"^\d{6}$")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


def _media_url(v: str | None) -> str | None:
    if not v:
        return None
    if v.startswith("/uploads/") or re.match(r"^https?://", v):
        return v
    raise ValueError("must be an uploaded file or an http(s) link")


def _phone(v: str | None) -> str | None:
    if not v:
        return None
    if not PHONE.match(v):
        raise ValueError("enter a valid phone number (7-15 digits, optional +)")
    return v


def _password(v: str) -> str:
    if len(v.encode()) > 72:
        raise ValueError("password is too long (max 72 characters)")
    if len(v) < 8 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
        raise ValueError("password needs at least 8 characters with letters and numbers")
    return v


# ---------- auth ----------
class LoginIn(Strict):
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=128)


# ---------- shop settings / templates ----------
class DayHours(Strict):
    open: str = "09:00"
    close: str = "20:00"
    closed: bool = False

    @field_validator("open", "close")
    @classmethod
    def _t(cls, v: str) -> str:
        if not TIME.match(v):
            raise ValueError("use HH:MM")
        return v


class ContactVisibility(Strict):
    show_phone: bool = True
    show_whatsapp: bool = True
    show_email: bool = False
    show_address: bool = True


def default_hours() -> dict:
    return {d: DayHours(closed=(d == "sun")).model_dump() for d in DAYS}


class ShopSettings(Strict):
    theme: Literal["classic", "modern", "bold"] = "classic"
    primary_color: str = "#0B3D2E"
    secondary_color: str = "#E7A400"
    product_display_style: Literal["grid", "list"] = "grid"
    opening_hours: dict[str, DayHours] = Field(default_factory=lambda: {d: DayHours() for d in DAYS})
    contact_visibility: ContactVisibility = Field(default_factory=ContactVisibility)
    can_publish_products: bool = True
    status: Literal["active", "inactive"] = "active"

    @field_validator("primary_color", "secondary_color")
    @classmethod
    def _c(cls, v: str) -> str:
        if not HEX.match(v):
            raise ValueError("use a hex colour like #0B3D2E")
        return v

    @field_validator("opening_hours")
    @classmethod
    def _h(cls, v: dict) -> dict:
        bad = set(v) - set(DAYS)
        if bad:
            raise ValueError(f"unknown days: {', '.join(sorted(bad))}")
        return v


class TemplateIn(Strict):
    name: str = Field(min_length=2, max_length=80)
    category: str = Field(min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=300)
    settings: ShopSettings


# ---------- shops ----------
class SellerAccountIn(Strict):
    username: str
    password: str
    login_enabled: bool = True

    @field_validator("username")
    @classmethod
    def _u(cls, v: str) -> str:
        if not USERNAME.match(v):
            raise ValueError("3-40 characters: letters, numbers, . _ -")
        return v.lower()

    @field_validator("password")
    @classmethod
    def _p(cls, v: str) -> str:
        return _password(v)


class ShopFields(Strict):
    name: str = Field(min_length=2, max_length=120)
    owner_name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=2000)
    logo_url: str | None = None
    banner_url: str | None = None
    phone: str
    whatsapp: str | None = None
    email: str | None = Field(default=None, max_length=160)
    address: str = Field(min_length=3, max_length=300)
    city: str = Field(min_length=2, max_length=80)
    district: str = Field(min_length=2, max_length=80)
    state: str = Field(min_length=2, max_length=80)
    pin_code: str
    maps_url: str | None = Field(default=None, max_length=600)

    _logo = field_validator("logo_url", "banner_url")(lambda cls, v: _media_url(v))
    _ph = field_validator("phone")(lambda cls, v: _phone(v) or (_ for _ in ()).throw(ValueError("phone is required")))
    _wa = field_validator("whatsapp")(lambda cls, v: _phone(v))

    @field_validator("email")
    @classmethod
    def _email(cls, v: str | None) -> str | None:
        if not v:
            return None
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
            raise ValueError("enter a valid email address")
        return v

    @field_validator("pin_code")
    @classmethod
    def _pin(cls, v: str) -> str:
        if not PIN.match(v):
            raise ValueError("PIN code must be 6 digits")
        return v

    @field_validator("maps_url")
    @classmethod
    def _maps(cls, v: str | None) -> str | None:
        if not v:
            return None
        if not v.startswith("https://"):
            raise ValueError("Google Maps link must start with https://")
        return v


class ShopCreate(ShopFields):
    template_id: int | None = None
    seller: SellerAccountIn
    # Appearance + settings: optional, fall back to the template, then to defaults.
    theme: Literal["classic", "modern", "bold"] | None = None
    primary_color: str | None = None
    secondary_color: str | None = None
    product_display_style: Literal["grid", "list"] | None = None
    opening_hours: dict[str, DayHours] | None = None
    contact_visibility: ContactVisibility | None = None
    can_publish_products: bool | None = None
    status: Literal["active", "inactive"] | None = None
    save_as_template: str | None = Field(default=None, min_length=2, max_length=80)

    @field_validator("primary_color", "secondary_color")
    @classmethod
    def _c(cls, v: str | None) -> str | None:
        if v is not None and not HEX.match(v):
            raise ValueError("use a hex colour like #0B3D2E")
        return v


class ShopUpdate(Strict):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    owner_name: str | None = Field(default=None, min_length=2, max_length=120)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=2000)
    logo_url: str | None = None
    banner_url: str | None = None
    phone: str | None = None
    whatsapp: str | None = None
    email: str | None = None
    address: str | None = Field(default=None, min_length=3, max_length=300)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    district: str | None = Field(default=None, min_length=2, max_length=80)
    state: str | None = Field(default=None, min_length=2, max_length=80)
    pin_code: str | None = None
    maps_url: str | None = None
    theme: Literal["classic", "modern", "bold"] | None = None
    primary_color: str | None = None
    secondary_color: str | None = None
    product_display_style: Literal["grid", "list"] | None = None
    opening_hours: dict[str, DayHours] | None = None
    contact_visibility: ContactVisibility | None = None
    can_publish_products: bool | None = None
    status: Literal["active", "inactive"] | None = None

    _logo = field_validator("logo_url", "banner_url")(lambda cls, v: _media_url(v))
    _ph = field_validator("phone", "whatsapp")(lambda cls, v: _phone(v))

    @field_validator("pin_code")
    @classmethod
    def _pin(cls, v: str | None) -> str | None:
        if v is not None and not PIN.match(v):
            raise ValueError("PIN code must be 6 digits")
        return v

    @field_validator("primary_color", "secondary_color")
    @classmethod
    def _c(cls, v: str | None) -> str | None:
        if v is not None and not HEX.match(v):
            raise ValueError("use a hex colour like #0B3D2E")
        return v

    @field_validator("maps_url")
    @classmethod
    def _maps(cls, v: str | None) -> str | None:
        if v and not v.startswith("https://"):
            raise ValueError("Google Maps link must start with https://")
        return v or None

    @field_validator("email")
    @classmethod
    def _email(cls, v: str | None) -> str | None:
        if v and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
            raise ValueError("enter a valid email address")
        return v or None


class StatusIn(Strict):
    status: Literal["active", "inactive"]


# ---------- sellers ----------
class SellerCreate(SellerAccountIn):
    shop_id: int


class SellerUpdate(Strict):
    login_enabled: bool | None = None
    password: str | None = None

    @field_validator("password")
    @classmethod
    def _p(cls, v: str | None) -> str | None:
        return _password(v) if v is not None else None


# ---------- products ----------
class ProductIn(Strict):
    name: str = Field(min_length=2, max_length=160)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = None
    price: float = Field(ge=0, le=10_000_000)
    unit: str = Field(default="piece", min_length=1, max_length=20)
    quantity: int = Field(default=0, ge=0, le=1_000_000)
    available: bool = True
    published: bool = False

    _img = field_validator("image_url")(lambda cls, v: _media_url(v))


class ProductUpdate(Strict):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str | None = None
    price: float | None = Field(default=None, ge=0, le=10_000_000)
    unit: str | None = Field(default=None, min_length=1, max_length=20)
    quantity: int | None = Field(default=None, ge=0, le=1_000_000)
    available: bool | None = None
    published: bool | None = None

    _img = field_validator("image_url")(lambda cls, v: _media_url(v))


class AdminProductUpdate(Strict):
    published: bool | None = None
    available: bool | None = None


# ---------- reviews / feedback ----------
class ReviewIn(Strict):
    customer_name: str | None = Field(default=None, max_length=80)
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=1000)
    product_id: int | None = None


class ReviewStatusIn(Strict):
    status: Literal["pending", "approved", "hidden"]


class FeedbackIn(Strict):
    name: str | None = Field(default=None, max_length=80)
    contact: str | None = Field(default=None, max_length=160)
    message: str = Field(min_length=3, max_length=2000)
    rating: int | None = Field(default=None, ge=1, le=5)
