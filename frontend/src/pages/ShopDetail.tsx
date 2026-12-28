import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ContactButtons, ProductCard, ReviewForm } from "../components/public";
import { Badge, EmptyState, ErrorState, ShopMark, Skeleton, Stars, useAsync } from "../components/ui";
import { get } from "../lib/api";
import { DAYS, dateLabel, onColor, openNow, timeLabel } from "../lib/format";
import type { PublicShopDetail } from "../lib/types";

export default function ShopDetail() {
  const { slug = "" } = useParams();
  const { data: shop, loading, error, reload } = useAsync(() => get<PublicShopDetail>(`/api/public/shops/${slug}`), [slug]);
  const [q, setQ] = useState("");
  const [inStock, setInStock] = useState(false);
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState("name");

  const products = useMemo(() => {
    if (!shop) return [];
    let list = shop.products.filter((p) => (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (!cat || p.category === cat) && (!inStock || p.stock_status !== "out_of_stock"));
    if (sort === "price_asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [shop, q, cat, inStock, sort]);

  if (loading) return <div className="mx-auto max-w-6xl space-y-4 px-4 py-8"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
  if (error) {
    const notFound = error.toLowerCase().includes("not found");
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        {notFound ? (
          <EmptyState title="We can't find that shop" action={<Link to="/shops" className="btn-primary">Browse all shops</Link>}>
            It may have been renamed or is not open on TECSO right now.
          </EmptyState>
        ) : <ErrorState message={error} onRetry={reload} />}
      </div>
    );
  }
  if (!shop) return null;

  const status = openNow(shop.opening_hours);
  const fg = onColor(shop.primary_color);
  const categories = [...new Set(shop.products.map((p) => p.category))];
  const mapsLink = shop.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop.name, shop.address, shop.city, shop.pin_code].filter(Boolean).join(", "))}`;
  const total = shop.review_count || 1;
  const hasBanner = !!shop.banner_url;

  // Theme changes the header treatment; all three keep the shop's own colours.
  const header =
    shop.theme === "modern" ? (
      <div className="border-b border-line">
        {hasBanner && <img src={shop.banner_url!} alt="" className="h-40 w-full object-cover sm:h-56" />}
        <div className="mx-auto max-w-6xl px-4 py-6">
          <HeaderBody />
          <div className="mt-5 h-1 w-24 rounded" style={{ background: shop.secondary_color }} />
        </div>
      </div>
    ) : shop.theme === "bold" ? (
      <div style={{ background: hasBanner ? `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)), center/cover url(${shop.banner_url})` : shop.primary_color, color: hasBanner ? "#fff" : fg }}>
        <div className="mx-auto max-w-6xl px-4 py-10"><HeaderBody inverse /></div>
      </div>
    ) : (
      <div>
        <div className="h-32 sm:h-44" style={{ background: hasBanner ? `center/cover url(${shop.banner_url})` : shop.primary_color }} />
        <div className="mx-auto -mt-10 max-w-6xl px-4"><div className="card p-5 shadow-sm"><HeaderBody /></div></div>
      </div>
    );

  function HeaderBody({ inverse = false }: { inverse?: boolean }) {
    return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <ShopMark name={shop!.name} logo={shop!.logo_url} color={inverse ? shop!.secondary_color : shop!.primary_color} size={72} />
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="mb-1 text-xs opacity-75"><Link to="/shops" className="hover:underline">Shops</Link> / {shop!.name}</nav>
          <h1 className="text-3xl font-extrabold">{shop!.name}</h1>
          <p className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${inverse ? "opacity-90" : "text-ink-soft"}`}>
            <span>{shop!.category}</span><span>{shop!.city}, {shop!.state}</span>
            {shop!.review_count > 0 ? (
              <span className="inline-flex items-center gap-1.5"><Stars value={shop!.avg_rating} size={15} /><strong className="tabular-nums">{shop!.avg_rating.toFixed(1)}</strong> ({shop!.review_count} review{shop!.review_count === 1 ? "" : "s"})</span>
            ) : <span>No reviews yet</span>}
            <Badge tone={status.open ? "green" : "gray"}>{status.text}</Badge>
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {header}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-12">
          {shop.description && <p className="max-w-2xl text-lg text-ink-soft">{shop.description}</p>}

          <section aria-labelledby="products-h">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 id="products-h" className="text-2xl font-bold">Products and prices</h2>
              <span className="text-sm text-ink-soft">{products.length} of {shop.products.length}</span>
            </div>
            {shop.products.length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]" role="search">
                <div><label htmlFor="sp-q" className="sr-only">Search this shop</label><input id="sp-q" className="input" placeholder={`Search ${shop.name}`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
                <div><label htmlFor="sp-c" className="sr-only">Category</label><select id="sp-c" className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label htmlFor="sp-s" className="sr-only">Sort</label><select id="sp-s" className="input" value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">Name A–Z</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></div>
                <label className="inline-flex items-center gap-2 text-sm font-medium sm:col-span-3"><input type="checkbox" className="h-4 w-4 accent-[#0B3D2E]" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> Only show items in stock</label>
              </div>
            )}
            {shop.products.length === 0 ? (
              <EmptyState title="No products listed yet">This shop hasn't published any products. Contact them directly to ask what's available.</EmptyState>
            ) : products.length === 0 ? (
              <EmptyState title="Nothing matches" action={<button className="btn-secondary" onClick={() => { setQ(""); setCat(""); setInStock(false); }}>Clear filters</button>}>Try a different word or remove a filter.</EmptyState>
            ) : shop.product_display_style === "list" ? (
              <div className="space-y-3">{products.map((p) => <ProductCard key={p.id} p={{ ...p, shop: undefined }} showShop={false} layout="list" />)}</div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{products.map((p) => <ProductCard key={p.id} p={{ ...p, shop: { slug: shop.slug, name: shop.name, city: shop.city, primary_color: shop.primary_color, logo_url: shop.logo_url } }} showShop={false} />)}</div>
            )}
          </section>

          <section aria-labelledby="reviews-h">
            <h2 id="reviews-h" className="mb-4 text-2xl font-bold">Customer reviews</h2>
            <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
              <div>
                {shop.review_count > 0 && (
                  <div className="card mb-4 flex items-center gap-6 p-4">
                    <div className="text-center"><p className="font-display text-4xl font-extrabold tabular-nums">{shop.avg_rating.toFixed(1)}</p><Stars value={shop.avg_rating} /><p className="mt-1 text-xs text-ink-soft">{shop.review_count} review{shop.review_count === 1 ? "" : "s"}</p></div>
                    <ul className="flex-1 space-y-1 text-xs" aria-label="Ratings breakdown">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <li key={n} className="flex items-center gap-2"><span className="w-8 tabular-nums">{n} star</span>
                          <span className="h-2 flex-1 overflow-hidden rounded bg-line"><span className="block h-full bg-marigold" style={{ width: `${((shop.rating_distribution[n] ?? 0) / total) * 100}%` }} /></span>
                          <span className="w-5 text-right tabular-nums text-ink-soft">{shop.rating_distribution[n] ?? 0}</span></li>
                      ))}
                    </ul>
                  </div>
                )}
                {shop.reviews.length === 0 ? <EmptyState title="No reviews yet">Be the first to share how it was to shop here.</EmptyState> : (
                  <ul className="space-y-3">
                    {shop.reviews.map((r) => (
                      <li key={r.id} className="card p-4">
                        <div className="flex items-center justify-between gap-2"><span className="font-semibold">{r.customer_name}</span><span className="text-xs text-ink-faint">{dateLabel(r.created_at)}</span></div>
                        <Stars value={r.rating} size={14} />
                        {r.product_name && <p className="mt-1 text-xs text-ink-soft">About {r.product_name}</p>}
                        {r.comment && <p className="mt-2 whitespace-pre-line text-sm">{r.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div><h3 className="mb-2 text-lg font-bold">Write a review</h3><ReviewForm slug={shop.slug} products={shop.products} accent={shop.primary_color} /></div>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start" aria-label="Shop information">
          <div className="card space-y-4 p-5">
            <h2 className="text-lg font-bold">Contact</h2>
            <ContactButtons shop={shop} />
            {shop.email && <p className="text-sm"><a className="font-semibold text-brand hover:underline" href={`mailto:${shop.email}`}>{shop.email}</a></p>}
            <p className="text-xs text-ink-faint">Shop ID {shop.shop_code} · Owner {shop.owner_name}</p>
          </div>
          <div className="card overflow-hidden">
            {import.meta.env.VITE_DEMO ? (
              <div className="flex h-32 items-center justify-center bg-brand-soft px-6 text-center text-sm text-ink-soft">The live map shows here on the real site. In this demo, use the Google Maps button below.</div>
            ) : (
              <iframe title={`Map showing ${shop.name}`} src={shop.maps_embed_url} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-48 w-full border-0" />
            )}
            <div className="space-y-2 p-5">
              <h2 className="text-lg font-bold">Location</h2>
              <address className="text-sm not-italic text-ink-soft">
                {shop.address ? <>{shop.address}<br /></> : null}{shop.city}, {shop.district}<br />{shop.state}{shop.pin_code ? ` ${shop.pin_code}` : ""}
              </address>
              <a className="btn-secondary btn-sm" href={mapsLink} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
            </div>
          </div>
          <div className="card p-5">
            <h2 className="mb-2 text-lg font-bold">Opening hours</h2>
            <dl className="space-y-1 text-sm">
              {DAYS.map(([k, label]) => { const h = shop.opening_hours?.[k]; return (
                <div key={k} className="flex justify-between"><dt className="text-ink-soft">{label}</dt><dd className="tabular-nums">{!h || h.closed ? "Closed" : `${timeLabel(h.open)} – ${timeLabel(h.close)}`}</dd></div>
              ); })}
            </dl>
          </div>
        </aside>
      </div>
    </>
  );
}

