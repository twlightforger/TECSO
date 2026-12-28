import { useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { post } from "../lib/api";
import { resetDemo } from "../demo/resetBridge";
import { useAuth } from "../lib/auth";
import { onColor, openNow, rupees, STOCK, telLink, unitLabel, whatsappLink } from "../lib/format";
import type { Product, PublicShop } from "../lib/types";
import { Badge, errMsg, Logo, ProductImage, ShopMark, StarInput, Stars, TextArea, TextField } from "./ui";

/* ---------------------------------------------------------------- layout */
export function PublicLayout() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
    setMenu(false);
  };
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? "bg-brand-soft text-brand" : "text-ink-soft hover:text-brand"}`;
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      {import.meta.env.VITE_DEMO && (
        <div className="bg-marigold/20 px-4 py-2 text-center text-sm text-ink">
          Live demo: everything you add or change is saved in this browser only.{" "}
          <Link to="/login" className="font-semibold underline">Sign in as admin or seller</Link>{" "}or{" "}
          <button className="font-semibold underline" onClick={() => { resetDemo(); window.location.reload(); }}>reset the demo data</button>.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" aria-label="TECSO home"><Logo /></Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            <NavLink to="/shops" className={link}>Shops</NavLink>
            <NavLink to="/products" className={link}>Products</NavLink>
            <NavLink to="/feedback" className={link}>Feedback</NavLink>
          </nav>
          <form onSubmit={submit} className="ml-auto hidden flex-1 md:block md:max-w-xs" role="search">
            <label htmlFor="nav-search" className="sr-only">Search products</label>
            <input id="nav-search" className="input" placeholder="Search rice, shirts, headphones…" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <Link to={user ? (user.role === "admin" ? "/admin" : "/seller") : "/login"} className="btn-secondary btn-sm ml-auto md:ml-0">
            {user ? (user.role === "admin" ? "Admin dashboard" : "My shop") : "Seller sign in"}
          </Link>
          <button className="btn-secondary btn-sm md:hidden" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu(!menu)}>
            {menu ? "Close" : "Menu"}
          </button>
        </div>
        {menu && (
          <div id="mobile-menu" className="space-y-3 border-t border-line px-4 py-3 md:hidden">
            <form onSubmit={submit} role="search">
              <label htmlFor="m-search" className="sr-only">Search products</label>
              <input id="m-search" className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
            </form>
            <nav className="flex flex-col" aria-label="Mobile">
              {[["/shops", "Shops"], ["/products", "Products"], ["/feedback", "Feedback"]].map(([to, label]) => (
                <NavLink key={to} to={to} className={link} onClick={() => setMenu(false)}>{label}</NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-16 bg-brand text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-sm text-white/75">Local shops, one marketplace. Check prices and stock here, then visit or message the shop.</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Browse</p>
            <ul className="mt-2 space-y-1.5 text-white/75">
              <li><Link className="hover:text-white" to="/shops">All shops</Link></li>
              <li><Link className="hover:text-white" to="/products?sort=price_asc">Lowest prices first</Link></li>
              <li><Link className="hover:text-white" to="/feedback">Tell us what you think</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Own a shop?</p>
            <p className="mt-2 text-white/75">Shops are added by the TECSO team. Contact us to get listed, then sign in with the account we create for you.</p>
            <Link to="/login" className="mt-2 inline-block font-semibold underline underline-offset-2">Seller sign in</Link>
          </div>
        </div>
        <div className="border-t border-white/15 py-4 text-center text-xs text-white/60">© {new Date().getFullYear()} TECSO Marketplace</div>
      </footer>
    </div>
  );
}

/* ---------------------------------------------------------------- cards */
export function ShopCard({ shop }: { shop: PublicShop }) {
  const status = openNow(shop.opening_hours);
  return (
    <Link to={`/shops/${shop.slug}`} className="card group block overflow-hidden transition-shadow hover:shadow-md">
      <div className="h-20" style={{ background: shop.banner_url ? `center/cover url(${shop.banner_url})` : shop.primary_color }} />
      <div className="p-4">
        <div className="-mt-10 mb-3 flex items-end justify-between">
          <span className="rounded-xl border-4 border-white bg-white"><ShopMark name={shop.name} logo={shop.logo_url} color={shop.primary_color} size={52} /></span>
          <Badge tone={status.open ? "green" : "gray"}>{status.open ? "Open now" : "Closed"}</Badge>
        </div>
        <h3 className="text-lg font-bold group-hover:underline">{shop.name}</h3>
        <p className="text-sm text-ink-soft">{shop.category} · {shop.city}</p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-1.5">
            {shop.review_count > 0 ? (<><Stars value={shop.avg_rating} size={14} /><span className="font-semibold tabular-nums">{shop.avg_rating.toFixed(1)}</span><span className="text-ink-faint">({shop.review_count})</span></>) : <span className="text-ink-faint">No reviews yet</span>}
          </span>
          <span className="text-ink-soft">{shop.product_count ?? 0} product{shop.product_count === 1 ? "" : "s"}</span>
        </div>
      </div>
    </Link>
  );
}

export function ProductCard({ p, showShop = true, layout = "grid" }: { p: Product; showShop?: boolean; layout?: "grid" | "list" }) {
  const stock = STOCK[p.stock_status];
  const color = p.shop?.primary_color ?? "#0B3D2E";
  const body = (
    <>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">{p.name}</h3>
        {showShop && p.shop && <Link to={`/shops/${p.shop.slug}`} className="text-sm text-ink-soft hover:text-brand hover:underline">{p.shop.name} · {p.shop.city}</Link>}
        {!showShop && <p className="text-sm text-ink-soft">{p.category}</p>}
      </div>
      <div className={layout === "list" ? "text-right" : "mt-3 flex items-end justify-between"}>
        <p className="price text-xl">{rupees(p.price)}<span className="text-sm font-medium text-ink-soft">{unitLabel(p.unit)}</span></p>
        <div className={`flex flex-wrap items-center gap-1.5 ${layout === "list" ? "mt-1 justify-end" : ""}`}>
          {p.is_lowest && <Badge tone="amber">Lowest price</Badge>}
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${stock.cls}`}>{p.stock_status === "low_stock" ? `Only ${p.quantity} left` : stock.label}</span>
        </div>
      </div>
    </>
  );
  if (layout === "list") {
    return (
      <div className="card flex items-center gap-4 p-3">
        <ProductImage src={p.image_url} name={p.name} color={color} className="h-16 w-16 shrink-0 rounded-lg" />
        {body}
      </div>
    );
  }
  return (
    <div className="card overflow-hidden">
      <ProductImage src={p.image_url} name={p.name} color={color} className="aspect-[4/3] w-full" />
      <div className="p-4">
        {body}
        {(p.compare_shops ?? 1) > 1 && (
          <Link to={`/products?q=${encodeURIComponent(p.name)}&sort=price_asc`} className="mt-3 block text-xs font-semibold text-brand hover:underline">
            Compare prices in {p.compare_shops} shops
          </Link>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- contact buttons */
export function ContactButtons({ shop, product }: { shop: Pick<PublicShop, "phone" | "whatsapp" | "name">; product?: string }) {
  if (!shop.phone && !shop.whatsapp) return <p className="text-sm text-ink-faint">This shop hasn't shared contact details.</p>;
  const msg = product ? `Hi ${shop.name}, is ${product} available?` : `Hi ${shop.name}, I found you on TECSO.`;
  return (
    <div className="flex flex-wrap gap-2">
      {shop.phone && <a className="btn-secondary" href={telLink(shop.phone)}>Call {shop.phone}</a>}
      {shop.whatsapp && <a className="btn-primary" href={whatsappLink(shop.whatsapp, msg)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
    </div>
  );
}

/* ---------------------------------------------------------------- forms */
export function ReviewForm({ slug, products, accent, onDone }: { slug: string; products: Product[]; accent: string; onDone?: () => void }) {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [productId, setProductId] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "ok" | "error"; text?: string }>({ kind: "idle" });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return setState({ kind: "error", text: "Choose a star rating first." });
    setState({ kind: "busy" });
    try {
      const r = await post<{ message: string }>(`/api/public/shops/${slug}/reviews`, {
        rating, customer_name: name || null, comment: comment || null, product_id: productId ? Number(productId) : null,
      });
      setState({ kind: "ok", text: r.message });
      setRating(0); setName(""); setComment(""); setProductId("");
      onDone?.();
    } catch (err) {
      setState({ kind: "error", text: errMsg(err) });
    }
  };
  if (state.kind === "ok") {
    return (
      <div role="status" className="rounded-card bg-emerald-50 p-5 text-emerald-900">
        <p className="font-semibold">{state.text}</p>
        <button className="mt-2 text-sm font-semibold underline" onClick={() => setState({ kind: "idle" })}>Write another review</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card space-y-4 p-5" aria-label="Write a review">
      <div>
        <p className="label">Your rating</p>
        <StarInput value={rating} onChange={setRating} />
      </div>
      <TextField label="Your name" hint="Optional. Leave blank to post as Anonymous." value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      {products.length > 0 && (
        <div>
          <label htmlFor="rv-product" className="label">About a product <span className="font-normal text-ink-faint">(optional)</span></label>
          <select id="rv-product" className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">The shop in general</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      <TextArea label="Your review" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} placeholder="What was it like to shop here?" />
      {state.kind === "error" && <p role="alert" className="text-sm font-medium text-red-700">{state.text}</p>}
      <button className="btn" style={{ background: accent, color: onColor(accent) }} disabled={state.kind === "busy"}>
        {state.kind === "busy" ? "Sending…" : "Submit review"}
      </button>
      <p className="text-xs text-ink-faint">Reviews appear after TECSO checks them. No account needed.</p>
    </form>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
