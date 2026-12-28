/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * In-browser stand-in for the TECSO FastAPI backend, used only by the hosted demo build.
 * It answers the same /api/* routes with the same JSON shapes, so the real React app runs unchanged.
 * Data lives in this browser (localStorage when available). The real backend is in /backend.
 */
const KEY = "tecso_demo_v1";
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const now = () => new Date().toISOString();

type Any = any;
let S: Any;

const hours = (open: string, close: string, closedDays: string[] = []) =>
  Object.fromEntries(DAYS.map((d) => [d, { open, close, closed: closedDays.includes(d) }]));
const DEFAULTS = () => ({
  theme: "classic", primary_color: "#0B3D2E", secondary_color: "#E7A400", product_display_style: "grid",
  opening_hours: hours("09:00", "20:00"),
  contact_visibility: { show_phone: true, show_whatsapp: true, show_email: false, show_address: true },
  can_publish_products: true, status: "active",
});
const SETTING_KEYS = ["theme", "primary_color", "secondary_color", "product_display_style", "opening_hours", "contact_visibility", "can_publish_products", "status"];

/* ------------------------------------------------------------------ seed */
function seed(): Any {
  const st: Any = { n: { shop: 0, user: 0, product: 0, review: 0, feedback: 0, template: 0 }, users: [], shops: [], products: [], reviews: [], feedback: [], templates: [] };
  const id = (k: string) => ++st.n[k];
  st.users.push({ id: id("user"), username: "admin", password: "Admin@12345", role: "admin", login_enabled: true, shop_id: null, created_at: now(), last_login: null });
  const tpl = (name: string, category: string, description: string, o: Any) => {
    const t = { id: id("template"), name, category, description, settings: { ...DEFAULTS(), ...o }, updated_at: now() };
    st.templates.push(t);
    return t;
  };
  const T: Any = {
    Grocery: tpl("Grocery Shop", "Grocery", "Daily essentials: early opening, grid of products, phone and WhatsApp visible.", { primary_color: "#1F6B3A", secondary_color: "#F2B705", opening_hours: hours("07:00", "22:00") }),
    Clothing: tpl("Clothing Store", "Clothing", "Fashion and apparel with a modern look.", { theme: "modern", primary_color: "#7A1F4B", secondary_color: "#E9B872", opening_hours: hours("10:00", "21:30") }),
    Electronics: tpl("Electronics Store", "Electronics", "Gadgets and accessories, bold theme with a list view.", { theme: "bold", primary_color: "#12355B", secondary_color: "#35A7FF", product_display_style: "list", opening_hours: hours("10:00", "21:00", ["sun"]) }),
    Home: tpl("Home & Kitchen Store", "Home & Kitchen", "Household goods and kitchenware.", { primary_color: "#8A4B1F", secondary_color: "#E8C07D", opening_hours: hours("09:30", "20:30") }),
  };
  const specs: Any[] = [
    ["Fresh Mart", "Grocery", "Lakshmi Narayanan", "Neighbourhood grocery with daily-fresh staples, pulses and cooking essentials at fair prices.", "+91 98400 10001", "hello@freshmart.example", "12, Usman Road, T. Nagar", "600017", "freshmart_seller",
      [["Basmati Rice", "Rice & Grains", 120, "kg", 250, "Long-grain aged basmati, sold loose by the kilogram."], ["Sunflower Oil", "Oils", 145, "litre", 120, "Refined sunflower oil for everyday cooking."], ["Sugar", "Staples", 48, "kg", 300, "Fine white crystal sugar."], ["Toor Dal", "Pulses", 110, "kg", 3, "Unpolished toor dal, cleaned and stone-free."], ["Aashirvaad Atta", "Flour", 65, "kg", 180, "Whole wheat atta, packed fresh."]],
      [[5, "Priya", "Always fresh and the rice is great value."], [4, "Karthik", "Good prices, a bit crowded in the evenings."], [5, "Meena", "Quick service and friendly staff."]]],
    ["Style Hub", "Clothing", "Farhan Sheikh", "Everyday and festive wear for men and women, with in-house alterations.", "+91 98400 10002", "care@stylehub.example", "45, Purasawalkam High Road", "600007", "stylehub_seller",
      [["Men's Casual Shirt", "Men", 699, "piece", 40, "Soft cotton shirt in sizes S to XXL."], ["Women's Kurti", "Women", 899, "piece", 35, "Printed straight-cut kurti with three-quarter sleeves."], ["Denim Jeans", "Men", 1199, "piece", 25, "Regular-fit stretch denim."], ["Cotton T-Shirt", "Men", 399, "piece", 80, "Plain round-neck tee in 8 colours."], ["Traditional Dress", "Women", 1499, "piece", 12, "Festive wear with zari border."]],
      [[4, "Anitha", "Nice collection and fair prices."], [5, "Rahul", "Found the perfect shirt, fitting was quick."]]],
    ["Tech World", "Electronics", "Suresh Babu", "Computer accessories and audio gear with a 6-month replacement warranty on all items.", "+91 98400 10003", "sales@techworld.example", "7, Ritchie Street, Anna Salai", "600002", "techworld_seller",
      [["Wireless Mouse", "Computer Accessories", 499, "piece", 60, "2.4 GHz wireless mouse with USB receiver."], ["Keyboard", "Computer Accessories", 799, "piece", 45, "Full-size quiet-key USB keyboard."], ["Bluetooth Speaker", "Audio", 1299, "piece", 18, "Portable speaker with 8-hour battery."], ["USB Cable", "Cables", 199, "piece", 0, "1 metre braided Type-C charging cable."], ["Headphones", "Audio", 999, "piece", 30, "Over-ear wired headphones with mic."]],
      [[5, "Dinesh", "Genuine products, honest advice."], [4, "Sana", "Good range, prices match online."], [3, "Arun", "Cable was out of stock when I visited."]]],
    ["Home Needs", "Home", "Revathi Iyer", "Kitchenware, storage and home decor for everyday living.", "+91 98400 10004", null, "88, Mount Road, Mylapore", "600004", "homeneeds_seller",
      [["Water Bottle", "Kitchen", 299, "piece", 70, "1 litre insulated steel bottle."], ["Storage Box", "Storage", 199, "piece", 90, "Airtight 2-litre plastic container."], ["Kitchen Set", "Kitchen", 899, "set", 20, "6-piece utensil set."], ["Table Lamp", "Decor", 599, "piece", 15, "LED table lamp with touch dimmer."], ["Wall Clock", "Decor", 449, "piece", 22, "Silent-sweep 12-inch wall clock."]],
      [[5, "Gayathri", "Lovely lamp, packed well."]]],
  ];
  for (const [name, tk, owner, desc, phone, email, address, pin, seller, prods, revs] of specs) {
    const t = T[tk];
    const sid = id("shop");
    const shop = {
      id: sid, shop_code: `TS-${String(sid).padStart(4, "0")}`, slug: slugify(name), name, owner_name: owner, category: t.category,
      logo_url: null, banner_url: null, description: desc, phone, whatsapp: phone, email, address, city: "Chennai", district: "Chennai", state: "Tamil Nadu", pin_code: pin,
      maps_url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${name}, ${address}, Chennai ${pin}`),
      ...JSON.parse(JSON.stringify(t.settings)), template_id: t.id, created_at: now(),
    };
    st.shops.push(shop);
    st.users.push({ id: id("user"), username: seller, password: "Seller@123", role: "seller", login_enabled: true, shop_id: sid, created_at: now(), last_login: null });
    for (const [pn, cat, price, unit, qty, d] of prods)
      st.products.push({ id: id("product"), shop_id: sid, name: pn, category: cat, description: d, image_url: null, price, unit, quantity: qty, available: qty > 0, published: true, created_at: now(), updated_at: now() });
    for (const [rating, who, comment] of revs)
      st.reviews.push({ id: id("review"), shop_id: sid, product_id: null, customer_name: who, rating, comment, status: "approved", created_at: now() });
  }
  st.reviews.push({ id: id("review"), shop_id: 1, product_id: null, customer_name: "Visitor", rating: 2, comment: "Waiting time was long. (demo pending review)", status: "pending", created_at: now() });
  st.feedback.push({ id: id("feedback"), name: "Deepa", contact: null, message: "Great idea to see prices of local shops in one place!", rating: 5, created_at: now() });
  st.feedback.push({ id: id("feedback"), name: "Anonymous", contact: null, message: "Please add more shops from Adyar.", rating: 4, created_at: now() });
  return st;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { S = JSON.parse(raw); return; }
  } catch { /* storage unavailable */ }
  S = seed();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* quota or blocked: keep in memory */ }
}
export function resetDemo() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  S = seed();
  save();
}

/* ------------------------------------------------------------------ helpers */
class HttpError extends Error {
  constructor(public status: number, public detail: Any) { super(typeof detail === "string" ? detail : "validation"); }
}
const fail = (status: number, detail: string): never => { throw new HttpError(status, detail); };
const invalid = (errs: Record<string, string>): never => {
  throw new HttpError(422, Object.entries(errs).map(([k, msg]) => ({ loc: ["body", ...k.split(".")], msg: `Value error, ${msg}` })));
};

function slugify(t: string) { return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "shop"; }
function uniqueSlug(name: string, excludeId?: number) {
  const base = slugify(name).slice(0, 90);
  let slug = base, n = 2;
  while (S.shops.some((s: Any) => s.slug === slug && s.id !== excludeId)) slug = `${base}-${n++}`;
  return slug;
}
const has = (hay: Any, needle: string) => String(hay ?? "").toLowerCase().includes(needle.toLowerCase());
const eq = (a: Any, b: string) => String(a ?? "").toLowerCase() === b.toLowerCase();
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const shopById = (id: number) => S.shops.find((s: Any) => s.id === id);
const sellerOf = (shopId: number) => S.users.find((u: Any) => u.role === "seller" && u.shop_id === shopId);

function ratingStats(): Map<number, [number, number]> {
  const acc = new Map<number, [number, number]>();
  for (const r of S.reviews) if (r.status === "approved") { const c = acc.get(r.shop_id) ?? [0, 0]; acc.set(r.shop_id, [c[0] + r.rating, c[1] + 1]); }
  const out = new Map<number, [number, number]>();
  acc.forEach(([sum, n], k) => out.set(k, [Math.round((sum / n) * 10) / 10, n]));
  return out;
}
const stockStatus = (p: Any) => (!p.available || p.quantity <= 0 ? "out_of_stock" : p.quantity <= 5 ? "low_stock" : "in_stock");
function productDict(p: Any, shop?: Any, extra?: Any) {
  const d: Any = { id: p.id, name: p.name, category: p.category, description: p.description, image_url: p.image_url, price: p.price, unit: p.unit, quantity: p.quantity, available: p.available, published: p.published, stock_status: stockStatus(p), updated_at: p.updated_at };
  if (shop) d.shop = { slug: shop.slug, name: shop.name, city: shop.city, primary_color: shop.primary_color, logo_url: shop.logo_url };
  return { ...d, ...(extra ?? {}) };
}
function reviewDict(r: Any, admin = false) {
  const product = r.product_id ? S.products.find((p: Any) => p.id === r.product_id) : null;
  const d: Any = { id: r.id, customer_name: r.customer_name, rating: r.rating, comment: r.comment, product_name: product?.name ?? null, created_at: r.created_at };
  if (admin) { const s = shopById(r.shop_id); Object.assign(d, { status: r.status, shop_id: r.shop_id, shop_name: s?.name, shop_slug: s?.slug }); }
  return d;
}
function publicShop(shop: Any) {
  const cv = shop.contact_visibility ?? {};
  const showAddr = cv.show_address !== false;
  return {
    shop_code: shop.shop_code, slug: shop.slug, name: shop.name, category: shop.category, logo_url: shop.logo_url, banner_url: shop.banner_url, description: shop.description,
    owner_name: shop.owner_name, city: shop.city, district: shop.district, state: shop.state, address: showAddr ? shop.address : null, pin_code: showAddr ? shop.pin_code : null,
    maps_url: shop.maps_url, maps_embed_url: "", phone: cv.show_phone !== false ? shop.phone : null, whatsapp: cv.show_whatsapp !== false ? shop.whatsapp : null,
    email: cv.show_email ? shop.email : null, theme: shop.theme, primary_color: shop.primary_color, secondary_color: shop.secondary_color,
    product_display_style: shop.product_display_style, opening_hours: shop.opening_hours,
  };
}
function adminShop(shop: Any, stats?: [number, number], productCount?: number) {
  const seller = sellerOf(shop.id);
  const { ...rest } = shop;
  return {
    ...rest, public_url: `/shops/${shop.slug}`,
    seller: seller ? { id: seller.id, username: seller.username, login_enabled: seller.login_enabled } : null,
    avg_rating: stats?.[0] ?? 0, review_count: stats?.[1] ?? 0, product_count: productCount ?? S.products.filter((p: Any) => p.shop_id === shop.id).length,
  };
}
const activeShops = () => S.shops.filter((s: Any) => s.status === "active");
const visibleProducts = () => S.products.filter((p: Any) => p.published && shopById(p.shop_id)?.status === "active");
function page<T>(items: T[], q: URLSearchParams, def = 24) {
  const limit = Math.min(100, Math.max(1, Number(q.get("limit") ?? def)));
  const offset = Math.max(0, Number(q.get("offset") ?? 0));
  return { total: items.length, items: items.slice(offset, offset + limit) };
}

/* ------------------------------------------------------------------ validation */
const PHONE = /^\+?[0-9 \-]{7,16}$/;
const HEXC = /^#[0-9a-fA-F]{6}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
function checkPassword(pw: string): string | null {
  if (typeof pw !== "string" || pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "password needs at least 8 characters with letters and numbers";
  return null;
}
function validateSettings(b: Any, errs: Record<string, string>) {
  if (b.theme != null && !["classic", "modern", "bold"].includes(b.theme)) errs.theme = "unknown theme";
  for (const k of ["primary_color", "secondary_color"]) if (b[k] != null && !HEXC.test(b[k])) errs[k] = "use a hex colour like #0B3D2E";
  if (b.product_display_style != null && !["grid", "list"].includes(b.product_display_style)) errs.product_display_style = "use grid or list";
  if (b.opening_hours) for (const [d, h] of Object.entries<Any>(b.opening_hours)) if (!DAYS.includes(d) || !TIME.test(h.open) || !TIME.test(h.close)) errs.opening_hours = "use HH:MM times";
}
function validateShopFields(b: Any, partial: boolean): Record<string, string> {
  const errs: Record<string, string> = {};
  const req = (k: string, min: number, label = k) => {
    const v = b[k];
    if (v === undefined && partial) return;
    if (typeof v !== "string" || v.trim().length < min) errs[k] = `${label.replace(/_/g, " ")} is required`;
  };
  req("name", 2); req("owner_name", 2); req("category", 2); req("address", 3); req("city", 2); req("district", 2); req("state", 2);
  if (b.phone !== undefined || !partial) { if (!b.phone || !PHONE.test(b.phone)) errs.phone = "enter a valid phone number (7-15 digits, optional +)"; }
  if (b.whatsapp && !PHONE.test(b.whatsapp)) errs.whatsapp = "enter a valid phone number (7-15 digits, optional +)";
  if (b.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)) errs.email = "enter a valid email address";
  if (b.pin_code !== undefined || !partial) { if (!/^\d{6}$/.test(b.pin_code ?? "")) errs.pin_code = "PIN code must be 6 digits"; }
  if (b.maps_url && !String(b.maps_url).startsWith("https://")) errs.maps_url = "Google Maps link must start with https://";
  validateSettings(b, errs);
  return errs;
}

/* ------------------------------------------------------------------ routes */
type Ctx = { m: string; q: URLSearchParams; body: Any; form: FormData | null; user: Any; p: string[] };
type Handler = (c: Ctx) => Any;
const routes: [string, RegExp, Handler, ("admin" | "seller" | "user" | null)?][] = [];
const add = (m: string, path: string, h: Handler, auth: "admin" | "seller" | "user" | null = null) =>
  routes.push([m, new RegExp("^" + path.replace(/:(\w+)/g, "([^/]+)") + "$"), h, auth]);
const NO_CONTENT = Symbol("204");

/* auth */
add("POST", "/api/auth/login", ({ body }) => {
  const username = String(body.username ?? "").trim().toLowerCase();
  const u = S.users.find((x: Any) => x.username === username);
  if (!u || u.password !== body.password) fail(401, "Wrong username or password.");
  if (!u.login_enabled) fail(403, "This account is disabled. Contact TECSO admin.");
  if (u.role === "seller" && shopById(u.shop_id)?.status !== "active") fail(403, "This shop is deactivated. Contact TECSO admin.");
  u.last_login = now(); save();
  return { access_token: `demo-${u.id}`, token_type: "bearer", user: userDict(u) };
});
const userDict = (u: Any) => {
  const s = u.shop_id ? shopById(u.shop_id) : null;
  return { id: u.id, username: u.username, role: u.role, shop: s ? { id: s.id, name: s.name, slug: s.slug, primary_color: s.primary_color } : null };
};
add("GET", "/api/auth/me", ({ user }) => userDict(user), "user");

/* public */
add("GET", "/api/public/filters", () => ({
  shop_categories: [...new Set<string>(activeShops().map((s: Any) => s.category))].sort(),
  cities: [...new Set<string>(activeShops().map((s: Any) => s.city))].sort(),
  product_categories: [...new Set<string>(visibleProducts().map((p: Any) => p.category))].sort(),
}));
add("GET", "/api/public/summary", () => ({ shops: activeShops().length, products: visibleProducts().length }));
add("GET", "/api/public/shops", ({ q }) => {
  const text = q.get("q"), cat = q.get("category"), city = q.get("city"), sort = q.get("sort") ?? "name";
  let shops = activeShops().filter((s: Any) =>
    (!text || has(s.name, text) || has(s.category, text) || has(s.city, text) || has(s.description, text)) && (!cat || eq(s.category, cat)) && (!city || eq(s.city, city)));
  const stats = ratingStats();
  let items = shops.map((s: Any) => {
    const [avg, cnt] = stats.get(s.id) ?? [0, 0];
    return { ...publicShop(s), avg_rating: avg, review_count: cnt, product_count: S.products.filter((p: Any) => p.shop_id === s.id && p.published).length, _id: s.id };
  });
  if (sort === "rating") items.sort((a: Any, b: Any) => b.avg_rating - a.avg_rating || b.review_count - a.review_count || a.name.localeCompare(b.name));
  else if (sort === "newest") items.sort((a: Any, b: Any) => b._id - a._id);
  else items.sort((a: Any, b: Any) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  const res = page(items, q, 24);
  res.items.forEach((i: Any) => delete i._id);
  shops = [];
  return res;
});
add("GET", "/api/public/shops/:slug", ({ p }) => {
  const shop = S.shops.find((s: Any) => s.slug === p[0] && s.status === "active");
  if (!shop) fail(404, "Shop not found.");
  const [avg, cnt] = ratingStats().get(shop.id) ?? [0, 0];
  const dist: Any = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const approved = S.reviews.filter((r: Any) => r.shop_id === shop.id && r.status === "approved");
  approved.forEach((r: Any) => dist[r.rating]++);
  const products = S.products.filter((x: Any) => x.shop_id === shop.id && x.published).sort((a: Any, b: Any) => a.name.localeCompare(b.name));
  const reviews = approved.sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at)).slice(0, 50);
  return { ...publicShop(shop), avg_rating: avg, review_count: cnt, rating_distribution: dist, products: products.map((x: Any) => productDict(x)), reviews: reviews.map((r: Any) => reviewDict(r)) };
});
add("GET", "/api/public/products", ({ q }) => {
  const text = q.get("q"), cat = q.get("category"), city = q.get("city"), shopSlug = q.get("shop"), inStock = q.get("in_stock") === "true", sort = q.get("sort") ?? "newest";
  const rows = visibleProducts().filter((x: Any) => {
    const s = shopById(x.shop_id);
    return (!text || has(x.name, text) || has(x.category, text) || has(x.description, text) || has(s.name, text)) && (!cat || eq(x.category, cat)) && (!city || eq(s.city, city))
      && (!shopSlug || s.slug === shopSlug) && (!inStock || (x.available && x.quantity > 0));
  });
  const cmp: Any = {
    price_asc: (a: Any, b: Any) => a.price - b.price || a.name.localeCompare(b.name), price_desc: (a: Any, b: Any) => b.price - a.price || a.name.localeCompare(b.name),
    name: (a: Any, b: Any) => a.name.localeCompare(b.name), newest: (a: Any, b: Any) => b.id - a.id,
  };
  rows.sort(cmp[sort] ?? cmp.newest);
  const res = page(rows, q, 24);
  const live = visibleProducts().filter((x: Any) => x.available && x.quantity > 0);
  res.items = res.items.map((x: Any) => {
    const same = live.filter((y: Any) => y.name.toLowerCase() === x.name.toLowerCase());
    const shops = new Set(same.map((y: Any) => y.shop_id)).size || 1;
    const min = same.length ? Math.min(...same.map((y: Any) => y.price)) : x.price;
    return productDict(x, shopById(x.shop_id), { compare_shops: shops, is_lowest: shops > 1 && x.price === min && x.available && x.quantity > 0 });
  });
  return res;
});
add("POST", "/api/public/shops/:slug/reviews", ({ p, body }) => {
  const shop = S.shops.find((s: Any) => s.slug === p[0] && s.status === "active");
  if (!shop) fail(404, "Shop not found.");
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) invalid({ rating: "rating must be between 1 and 5" });
  if (body.product_id != null && !S.products.some((x: Any) => x.id === body.product_id && x.shop_id === shop.id)) fail(422, "That product does not belong to this shop.");
  const r = { id: ++S.n.review, shop_id: shop.id, product_id: body.product_id ?? null, customer_name: String(body.customer_name || "Anonymous").slice(0, 80), rating: body.rating, comment: body.comment ? String(body.comment).slice(0, 1000) : null, status: "pending", created_at: now() };
  S.reviews.push(r); save();
  return { id: r.id, status: r.status, message: "Thank you! Your review will appear after TECSO checks it." };
});
add("POST", "/api/public/feedback", ({ body }) => {
  if (typeof body.message !== "string" || body.message.trim().length < 3) invalid({ message: "message is too short" });
  S.feedback.push({ id: ++S.n.feedback, name: body.name || "Anonymous", contact: body.contact || null, message: body.message.trim(), rating: body.rating ?? null, created_at: now() }); save();
  return { message: "Thank you for your feedback." };
});

/* uploads (resized in the browser and stored as a data URL) */
async function toDataUrl(file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) fail(413, "Image is too large. Maximum size is 3 MB.");
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) fail(415, "Only PNG, JPG, GIF or WebP images are allowed.");
  const src = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("read")); r.readAsDataURL(file); });
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("img")); i.src = src; });
    const k = Math.min(1, 640 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.85);
  } catch { return src; }
}

/* admin */
add("GET", "/api/admin/overview", () => {
  const cnt = (a: Any[], f: (x: Any) => boolean = () => true) => a.filter(f).length;
  const approved = S.reviews.filter((r: Any) => r.status === "approved");
  const cats = new Map<string, number>();
  S.shops.forEach((s: Any) => cats.set(s.category, (cats.get(s.category) ?? 0) + 1));
  const stats = ratingStats();
  const top = activeShops().map((s: Any) => { const [avg, c] = stats.get(s.id) ?? [0, 0]; return { id: s.id, name: s.name, slug: s.slug, avg_rating: avg, review_count: c }; })
    .filter((s: Any) => s.review_count).sort((a: Any, b: Any) => b.avg_rating - a.avg_rating || b.review_count - a.review_count).slice(0, 5);
  const recent = [...S.reviews].sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at) || b.id - a.id).slice(0, 6);
  return {
    shops: { total: S.shops.length, active: cnt(S.shops, (s) => s.status === "active"), inactive: cnt(S.shops, (s) => s.status === "inactive") },
    sellers: cnt(S.users, (u) => u.role === "seller"),
    products: { total: S.products.length, published: cnt(S.products, (x) => x.published), out_of_stock: cnt(S.products, (x) => x.quantity <= 0 || !x.available) },
    reviews: { total: S.reviews.length, pending: cnt(S.reviews, (r) => r.status === "pending"), approved: approved.length, hidden: cnt(S.reviews, (r) => r.status === "hidden") },
    feedback: S.feedback.length, templates: S.templates.length,
    avg_rating: approved.length ? Math.round((approved.reduce((a: number, r: Any) => a + r.rating, 0) / approved.length) * 10) / 10 : 0,
    categories: [...cats.entries()].map(([category, shops]) => ({ category, shops })).sort((a, b) => b.shops - a.shops),
    top_shops: top, recent_reviews: recent.map((r: Any) => reviewDict(r, true)),
  };
}, "admin");
add("GET", "/api/admin/shops", ({ q }) => {
  const text = q.get("q"), st = q.get("status"), cat = q.get("category");
  const stats = ratingStats();
  return S.shops.filter((s: Any) => (!text || has(s.name, text) || has(s.owner_name, text) || has(s.shop_code, text) || has(s.city, text)) && (!st || s.status === st) && (!cat || eq(s.category, cat)))
    .sort((a: Any, b: Any) => a.id - b.id).map((s: Any) => adminShop(s, stats.get(s.id)));
}, "admin");
add("GET", "/api/admin/shops/:id", ({ p }) => { const s = shopById(Number(p[0])); if (!s) fail(404, "Shop not found."); return adminShop(s, ratingStats().get(s.id)); }, "admin");
add("GET", "/api/admin/shops/:id/config", ({ p }) => {
  const s = shopById(Number(p[0])); if (!s) fail(404, "Shop not found.");
  return { category: s.category, settings: Object.fromEntries(SETTING_KEYS.map((k) => [k, clone(s[k])])) };
}, "admin");
add("POST", "/api/admin/shops", ({ body }) => {
  const errs = validateShopFields(body, false);
  const sel = body.seller ?? {};
  if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(sel.username ?? "")) errs["seller.username"] = "3-40 characters: letters, numbers, . _ -";
  const pe = checkPassword(sel.password); if (pe) errs["seller.password"] = pe;
  if (Object.keys(errs).length) invalid(errs);
  const tpl = body.template_id != null ? S.templates.find((t: Any) => t.id === body.template_id) : null;
  if (body.template_id != null && !tpl) fail(422, "Template not found.");
  const username = sel.username.toLowerCase();
  if (S.users.some((u: Any) => u.username === username)) fail(409, "That username is already taken.");
  if (body.save_as_template && S.templates.some((t: Any) => eq(t.name, body.save_as_template))) fail(409, "A template with that name already exists.");
  const settings: Any = { ...DEFAULTS(), ...(tpl ? clone(tpl.settings) : {}) };
  for (const k of SETTING_KEYS) if (body[k] != null) settings[k] = body[k];
  const id = ++S.n.shop;
  const shop: Any = {
    id, shop_code: `TS-${String(id).padStart(4, "0")}`, slug: uniqueSlug(body.name), name: body.name.trim(), owner_name: body.owner_name.trim(), category: body.category.trim(),
    logo_url: body.logo_url ?? null, banner_url: body.banner_url ?? null, description: body.description ?? null, phone: body.phone, whatsapp: body.whatsapp ?? null, email: body.email ?? null,
    address: body.address.trim(), city: body.city.trim(), district: body.district.trim(), state: body.state.trim(), pin_code: body.pin_code, maps_url: body.maps_url ?? null,
    ...settings, template_id: tpl?.id ?? null, created_at: now(),
  };
  S.shops.push(shop);
  S.users.push({ id: ++S.n.user, username, password: sel.password, role: "seller", login_enabled: sel.login_enabled !== false, shop_id: id, created_at: now(), last_login: null });
  if (body.save_as_template) S.templates.push({ id: ++S.n.template, name: body.save_as_template, category: shop.category, description: null, settings: Object.fromEntries(SETTING_KEYS.map((k) => [k, clone(shop[k])])), updated_at: now() });
  save();
  return { __status: 201, ...adminShop(shop, undefined, 0) };
}, "admin");
add("PATCH", "/api/admin/shops/:id", ({ p, body }) => {
  const s = shopById(Number(p[0])); if (!s) fail(404, "Shop not found.");
  const errs = validateShopFields(body, true); if (Object.keys(errs).length) invalid(errs);
  const renamed = body.name && body.name !== s.name;
  for (const [k, v] of Object.entries<Any>(body)) {
    if (k in s && k !== "id" && k !== "shop_code" && k !== "slug") { if ((k === "opening_hours" || k === "contact_visibility") && v == null) continue; s[k] = v === "" ? null : v; }
  }
  if (renamed) s.slug = uniqueSlug(s.name, s.id);
  save();
  return adminShop(s, ratingStats().get(s.id));
}, "admin");
add("PATCH", "/api/admin/shops/:id/status", ({ p, body }) => {
  const s = shopById(Number(p[0])); if (!s) fail(404, "Shop not found.");
  if (!["active", "inactive"].includes(body.status)) invalid({ status: "use active or inactive" });
  s.status = body.status; save(); return { id: s.id, status: s.status };
}, "admin");
add("DELETE", "/api/admin/shops/:id", ({ p }) => {
  const id = Number(p[0]); if (!shopById(id)) fail(404, "Shop not found.");
  S.shops = S.shops.filter((s: Any) => s.id !== id); S.users = S.users.filter((u: Any) => u.shop_id !== id);
  S.products = S.products.filter((x: Any) => x.shop_id !== id); S.reviews = S.reviews.filter((r: Any) => r.shop_id !== id); save(); return NO_CONTENT;
}, "admin");
add("POST", "/api/admin/shops/:id/save-as-template", ({ p, q }) => {
  const s = shopById(Number(p[0])); if (!s) fail(404, "Shop not found.");
  const name = (q.get("name") ?? "").trim(); if (name.length < 2) invalid({ name: "template name is required" });
  if (S.templates.some((t: Any) => eq(t.name, name))) fail(409, "A template with that name already exists.");
  const t = { id: ++S.n.template, name, category: s.category, description: null, settings: Object.fromEntries(SETTING_KEYS.map((k) => [k, clone(s[k])])), updated_at: now() };
  S.templates.push(t); save(); return { __status: 201, ...t };
}, "admin");

/* templates */
add("GET", "/api/admin/templates", () => S.templates.slice().sort((a: Any, b: Any) => a.name.localeCompare(b.name)).map((t: Any) => ({ ...t, shops_using: S.shops.filter((s: Any) => s.template_id === t.id).length })), "admin");
function templateBody(body: Any) {
  const errs: Record<string, string> = {};
  if (typeof body.name !== "string" || body.name.trim().length < 2) errs.name = "template name is required";
  if (typeof body.category !== "string" || body.category.trim().length < 2) errs.category = "category is required";
  validateSettings(body.settings ?? {}, errs);
  if (Object.keys(errs).length) invalid(errs);
}
add("POST", "/api/admin/templates", ({ body }) => {
  templateBody(body);
  if (S.templates.some((t: Any) => eq(t.name, body.name))) fail(409, "A template with that name already exists.");
  const t = { id: ++S.n.template, name: body.name.trim(), category: body.category.trim(), description: body.description ?? null, settings: { ...DEFAULTS(), ...body.settings }, updated_at: now() };
  S.templates.push(t); save(); return { __status: 201, ...t };
}, "admin");
add("PUT", "/api/admin/templates/:id", ({ p, body }) => {
  const t = S.templates.find((x: Any) => x.id === Number(p[0])); if (!t) fail(404, "Template not found.");
  templateBody(body);
  if (S.templates.some((x: Any) => x.id !== t.id && eq(x.name, body.name))) fail(409, "A template with that name already exists.");
  Object.assign(t, { name: body.name.trim(), category: body.category.trim(), description: body.description ?? null, settings: { ...DEFAULTS(), ...body.settings }, updated_at: now() });
  save(); return t;
}, "admin");
add("POST", "/api/admin/templates/:id/duplicate", ({ p }) => {
  const t = S.templates.find((x: Any) => x.id === Number(p[0])); if (!t) fail(404, "Template not found.");
  let name = `${t.name} (copy)`, n = 2;
  while (S.templates.some((x: Any) => eq(x.name, name))) name = `${t.name} (copy ${n++})`;
  const c = { ...clone(t), id: ++S.n.template, name, updated_at: now() };
  S.templates.push(c); save(); return { __status: 201, ...c };
}, "admin");
add("DELETE", "/api/admin/templates/:id", ({ p }) => {
  const id = Number(p[0]); if (!S.templates.some((t: Any) => t.id === id)) fail(404, "Template not found.");
  S.templates = S.templates.filter((t: Any) => t.id !== id); S.shops.forEach((s: Any) => { if (s.template_id === id) s.template_id = null; }); save(); return NO_CONTENT;
}, "admin");

/* sellers */
const sellerDict = (u: Any) => {
  const s = u.shop_id ? shopById(u.shop_id) : null;
  return { id: u.id, username: u.username, login_enabled: u.login_enabled, shop: s ? { id: s.id, name: s.name, shop_code: s.shop_code, status: s.status } : null, last_login: u.last_login, created_at: u.created_at };
};
add("GET", "/api/admin/sellers", () => S.users.filter((u: Any) => u.role === "seller").sort((a: Any, b: Any) => a.id - b.id).map(sellerDict), "admin");
add("POST", "/api/admin/sellers", ({ body }) => {
  const errs: Record<string, string> = {};
  if (!/^[a-zA-Z0-9_.-]{3,40}$/.test(body.username ?? "")) errs.username = "3-40 characters: letters, numbers, . _ -";
  const pe = checkPassword(body.password); if (pe) errs.password = pe;
  if (Object.keys(errs).length) invalid(errs);
  const shop = shopById(body.shop_id); if (!shop) fail(404, "Shop not found.");
  if (sellerOf(shop.id)) fail(409, "This shop already has a seller account.");
  const username = body.username.toLowerCase();
  if (S.users.some((u: Any) => u.username === username)) fail(409, "That username is already taken.");
  const u = { id: ++S.n.user, username, password: body.password, role: "seller", login_enabled: body.login_enabled !== false, shop_id: shop.id, created_at: now(), last_login: null };
  S.users.push(u); save(); return { __status: 201, ...sellerDict(u) };
}, "admin");
add("PATCH", "/api/admin/sellers/:id", ({ p, body }) => {
  const u = S.users.find((x: Any) => x.id === Number(p[0]) && x.role === "seller"); if (!u) fail(404, "Seller not found.");
  if (body.password != null) { const pe = checkPassword(body.password); if (pe) invalid({ password: pe }); u.password = body.password; }
  if (body.login_enabled != null) u.login_enabled = body.login_enabled;
  save(); return sellerDict(u);
}, "admin");
add("DELETE", "/api/admin/sellers/:id", ({ p }) => {
  const id = Number(p[0]); if (!S.users.some((u: Any) => u.id === id && u.role === "seller")) fail(404, "Seller not found.");
  S.users = S.users.filter((u: Any) => u.id !== id); save(); return NO_CONTENT;
}, "admin");

/* admin products, reviews, feedback */
add("GET", "/api/admin/products", ({ q }) => {
  const text = q.get("q"), sid = q.get("shop_id"), pub = q.get("published");
  return S.products.filter((x: Any) => (!text || has(x.name, text) || has(x.category, text)) && (!sid || x.shop_id === Number(sid)) && (pub == null || x.published === (pub === "true")))
    .sort((a: Any, b: Any) => a.shop_id - b.shop_id || a.name.localeCompare(b.name)).map((x: Any) => { const s = shopById(x.shop_id); return productDict(x, s, { shop_id: s.id, shop_name: s.name }); });
}, "admin");
add("PATCH", "/api/admin/products/:id", ({ p, body }) => {
  const x = S.products.find((y: Any) => y.id === Number(p[0])); if (!x) fail(404, "Product not found.");
  if (body.published != null) x.published = body.published;
  if (body.available != null) x.available = body.available;
  x.updated_at = now(); save(); return productDict(x);
}, "admin");
add("DELETE", "/api/admin/products/:id", ({ p }) => {
  const id = Number(p[0]); if (!S.products.some((x: Any) => x.id === id)) fail(404, "Product not found.");
  S.products = S.products.filter((x: Any) => x.id !== id); save(); return NO_CONTENT;
}, "admin");
add("GET", "/api/admin/reviews", ({ q }) => {
  const st = q.get("status"), sid = q.get("shop_id");
  return S.reviews.filter((r: Any) => (!st || r.status === st) && (!sid || r.shop_id === Number(sid)))
    .sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at) || b.id - a.id).map((r: Any) => reviewDict(r, true));
}, "admin");
add("PATCH", "/api/admin/reviews/:id", ({ p, body }) => {
  const r = S.reviews.find((x: Any) => x.id === Number(p[0])); if (!r) fail(404, "Review not found.");
  if (!["pending", "approved", "hidden"].includes(body.status)) invalid({ status: "unknown status" });
  r.status = body.status; save(); return reviewDict(r, true);
}, "admin");
add("DELETE", "/api/admin/reviews/:id", ({ p }) => {
  const id = Number(p[0]); if (!S.reviews.some((r: Any) => r.id === id)) fail(404, "Review not found.");
  S.reviews = S.reviews.filter((r: Any) => r.id !== id); save(); return NO_CONTENT;
}, "admin");
add("GET", "/api/admin/feedback", () => S.feedback.slice().sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at) || b.id - a.id), "admin");
add("DELETE", "/api/admin/feedback/:id", ({ p }) => {
  const id = Number(p[0]); if (!S.feedback.some((f: Any) => f.id === id)) fail(404, "Feedback not found.");
  S.feedback = S.feedback.filter((f: Any) => f.id !== id); save(); return NO_CONTENT;
}, "admin");

/* seller (always scoped to the signed-in seller's own shop) */
const myShop = (u: Any) => shopById(u.shop_id);
const ownProduct = (u: Any, id: number) => { const x = S.products.find((y: Any) => y.id === id && y.shop_id === u.shop_id); if (!x) fail(404, "Product not found."); return x; };
const checkPublish = (u: Any, wants: boolean) => { if (wants && !myShop(u).can_publish_products) fail(403, "Publishing is turned off for your shop. Ask TECSO admin to enable it."); };
function productBody(b: Any, partial: boolean) {
  const errs: Record<string, string> = {};
  if (!partial || b.name !== undefined) if (typeof b.name !== "string" || b.name.trim().length < 2) errs.name = "name is required";
  if (!partial || b.price !== undefined) if (typeof b.price !== "number" || !(b.price >= 0) || b.price > 10_000_000) errs.price = "enter a price of 0 or more";
  if (b.quantity !== undefined && (!Number.isInteger(b.quantity) || b.quantity < 0)) errs.quantity = "quantity must be 0 or more";
  if (Object.keys(errs).length) invalid(errs);
}
add("GET", "/api/seller/shop", ({ user }) => { const s = myShop(user); const r: Any = adminShop(s, ratingStats().get(s.id)); delete r.seller; delete r.template_id; return r; }, "seller");
add("GET", "/api/seller/dashboard", ({ user }) => {
  const s = myShop(user), mine = S.products.filter((x: Any) => x.shop_id === s.id);
  const [avg, cnt] = ratingStats().get(s.id) ?? [0, 0];
  const low = mine.filter((x: Any) => x.available && x.quantity <= 5).sort((a: Any, b: Any) => a.quantity - b.quantity).slice(0, 5);
  const recent = S.reviews.filter((r: Any) => r.shop_id === s.id && r.status === "approved").sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  return {
    shop: { name: s.name, slug: s.slug, shop_code: s.shop_code, can_publish_products: s.can_publish_products },
    products: { total: mine.length, published: mine.filter((x: Any) => x.published).length, drafts: mine.filter((x: Any) => !x.published).length, out_of_stock: mine.filter((x: Any) => x.quantity <= 0 || !x.available).length },
    avg_rating: avg, review_count: cnt, pending_reviews: S.reviews.filter((r: Any) => r.shop_id === s.id && r.status === "pending").length,
    low_stock: low.map((x: Any) => productDict(x)), recent_reviews: recent.map((r: Any) => reviewDict(r)),
  };
}, "seller");
add("GET", "/api/seller/products", ({ user }) => S.products.filter((x: Any) => x.shop_id === user.shop_id).sort((a: Any, b: Any) => a.name.localeCompare(b.name)).map((x: Any) => productDict(x)), "seller");
add("POST", "/api/seller/products", ({ user, body }) => {
  if ("shop_id" in body) invalid({ shop_id: "extra inputs are not permitted" });
  productBody(body, false); checkPublish(user, !!body.published);
  const x = { id: ++S.n.product, shop_id: user.shop_id, name: body.name.trim(), category: body.category || myShop(user).category, description: body.description ?? null, image_url: body.image_url ?? null,
    price: body.price, unit: body.unit || "piece", quantity: body.quantity ?? 0, available: body.available !== false, published: !!body.published, created_at: now(), updated_at: now() };
  S.products.push(x); save(); return { __status: 201, ...productDict(x) };
}, "seller");
add("PATCH", "/api/seller/products/:id", ({ user, p, body }) => {
  if ("shop_id" in body) invalid({ shop_id: "extra inputs are not permitted" });
  const x = ownProduct(user, Number(p[0])); productBody(body, true);
  if (body.published && !x.published) checkPublish(user, true);
  for (const k of ["name", "category", "description", "image_url", "price", "unit", "quantity", "available", "published"]) if (k in body && (body[k] !== null || k === "description" || k === "image_url")) x[k] = body[k];
  x.updated_at = now(); save(); return productDict(x);
}, "seller");
add("DELETE", "/api/seller/products/:id", ({ user, p }) => { const x = ownProduct(user, Number(p[0])); S.products = S.products.filter((y: Any) => y.id !== x.id); save(); return NO_CONTENT; }, "seller");
add("GET", "/api/seller/reviews", ({ user }) => {
  const rows = S.reviews.filter((r: Any) => r.shop_id === user.shop_id && r.status === "approved").sort((a: Any, b: Any) => b.created_at.localeCompare(a.created_at));
  const [avg, cnt] = ratingStats().get(user.shop_id) ?? [0, 0];
  return { avg_rating: avg, review_count: cnt, items: rows.map((r: Any) => reviewDict(r)) };
}, "seller");

/* ------------------------------------------------------------------ fetch override */
function currentUser(headers: Headers): Any {
  const m = /^Bearer demo-(\d+)$/.exec(headers.get("Authorization") ?? "");
  const u = m ? S.users.find((x: Any) => x.id === Number(m[1])) : null;
  if (!u || !u.login_enabled) fail(401, "Please sign in.");
  return u;
}
const json = (status: number, data: Any) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

async function handle(req: Request, url: URL): Promise<Response> {
  try {
    if (req.method === "POST" && url.pathname === "/api/uploads") {
      currentUser(req.headers);
      const file = (await req.formData()).get("file");
      if (!(file instanceof File)) invalid({ file: "choose an image" });
      return json(201, { url: await toDataUrl(file as File) });
    }
    for (const [m, re, h, auth] of routes) {
      if (m !== req.method) continue;
      const match = re.exec(url.pathname);
      if (!match) continue;
      let user: Any = null;
      if (auth) {
        user = currentUser(req.headers);
        if (auth === "admin" && user.role !== "admin") fail(403, "Admin access only.");
        if (auth === "seller") {
          if (user.role !== "seller" || !user.shop_id) fail(403, "Seller access only.");
          if (myShop(user)?.status !== "active") fail(403, "This shop is deactivated. Contact TECSO admin.");
        }
      }
      const text = req.method === "GET" || req.method === "DELETE" ? "" : await req.text();
      const out = h({ m: req.method, q: url.searchParams, body: text ? JSON.parse(text) : {}, form: null, user, p: match.slice(1) });
      if (out === NO_CONTENT) return json(204, null);
      if (out && typeof out === "object" && "__status" in out) { const { __status, ...rest } = out; return json(__status, rest); }
      return json(200, out);
    }
    if (url.pathname.startsWith("/api/admin") || url.pathname.startsWith("/api/seller")) {
      currentUser(req.headers);
      return json(405, { detail: "Method not allowed." });
    }
    return json(404, { detail: "Not found." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { detail: e.detail });
    return json(500, { detail: "Something went wrong on our side. Please try again." });
  }
}

export function installMockApi() {
  load();
  save();
  const real = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input instanceof Request ? input : new URL(String(input), window.location.href), init);
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return new Promise((r) => setTimeout(r, 60)).then(() => handle(req, url));
    return real(input as RequestInfo, init);
  };
}
