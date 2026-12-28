import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Section, ProductCard, ShopCard } from "../components/public";
import { ErrorState, Skeleton, useAsync } from "../components/ui";
import { get } from "../lib/api";
import { rupees, unitLabel } from "../lib/format";
import type { Product, PublicShop } from "../lib/types";

/** The hero is a price board built from real database rows - the thing TECSO is actually for. */
function PriceBoard() {
  const { data, loading, error, reload } = useAsync(() => get<{ items: Product[] }>("/api/public/products?sort=price_asc&in_stock=true&limit=8"), []);
  return (
    <div className="rounded-card bg-brand p-5 text-white shadow-xl sm:p-6" aria-labelledby="board-title">
      <div className="flex items-baseline justify-between">
        <h2 id="board-title" className="text-lg font-bold">Lowest prices in stock now</h2>
        <Link to="/products?sort=price_asc&in_stock=true" className="text-sm font-semibold text-white/80 underline underline-offset-2 hover:text-white">See all</Link>
      </div>
      {error ? (
        <div className="mt-4"><ErrorState message={error} onRetry={reload} /></div>
      ) : (
        <ul className="mt-3 divide-y divide-white/15">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <li key={i} className="py-3"><Skeleton className="h-6 bg-white/10" /></li>)
            : data?.items.map((p) => (
                <li key={p.id}>
                  <Link to={`/shops/${p.shop!.slug}`} className="flex items-baseline gap-3 py-3 hover:bg-white/5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-xs text-white/65">{p.shop!.name}</span>
                    </span>
                    <span className="font-display text-xl font-bold tabular-nums text-[#FFD66B]">
                      {rupees(p.price)}<span className="text-xs font-medium text-white/65">{unitLabel(p.unit)}</span>
                    </span>
                  </Link>
                </li>
              ))}
        </ul>
      )}
    </div>
  );
}

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const shops = useAsync(() => get<{ items: PublicShop[] }>("/api/public/shops?sort=rating&limit=4"), []);
  const latest = useAsync(() => get<{ items: Product[] }>("/api/public/products?sort=newest&limit=8"), []);
  const filters = useAsync(() => get<{ shop_categories: string[] }>("/api/public/filters"), []);
  const summary = useAsync(() => get<{ shops: number; products: number }>("/api/public/summary"), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <>
      <div className="border-b border-line bg-chalk">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-[1.1fr_1fr] md:py-16">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.05] text-brand sm:text-5xl">Check the price and the stock before you walk over.</h1>
            <p className="mt-4 max-w-lg text-lg text-ink-soft">
              TECSO lists real prices from local shops. Compare, then call or WhatsApp the shop. No account needed.
            </p>
            <form onSubmit={submit} className="mt-6 flex max-w-lg gap-2" role="search">
              <label htmlFor="hero-search" className="sr-only">Search products</label>
              <input id="hero-search" className="input !py-3 text-base" placeholder="Try “rice”, “kurti” or “speaker”" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn-primary !px-5">Search</button>
            </form>
            {summary.data && (
              <p className="mt-4 text-sm text-ink-soft">
                <strong className="tabular-nums text-ink">{summary.data.products}</strong> products from <strong className="tabular-nums text-ink">{summary.data.shops}</strong> local shops
              </p>
            )}
          </div>
          <PriceBoard />
        </div>
      </div>

      {filters.data && filters.data.shop_categories.length > 0 && (
        <div className="mx-auto max-w-6xl px-4 pt-8">
          <p className="mb-3 text-sm font-semibold text-ink-soft">Shop by category</p>
          <div className="flex flex-wrap gap-2">
            {filters.data.shop_categories.map((c) => (
              <Link key={c} to={`/shops?category=${encodeURIComponent(c)}`} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-brand hover:bg-brand-soft">{c}</Link>
            ))}
          </div>
        </div>
      )}

      <Section title="Top-rated shops" action={<Link className="text-sm font-semibold text-brand hover:underline" to="/shops">View all shops</Link>}>
        {shops.error ? <ErrorState message={shops.error} onRetry={shops.reload} /> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shops.loading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />) : shops.data?.items.map((s) => <ShopCard key={s.slug} shop={s} />)}
          </div>
        )}
      </Section>

      <Section title="Just added" action={<Link className="text-sm font-semibold text-brand hover:underline" to="/products">Browse all products</Link>}>
        {latest.error ? <ErrorState message={latest.error} onRetry={latest.reload} /> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {latest.loading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-60" />) : latest.data?.items.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </Section>
    </>
  );
}
