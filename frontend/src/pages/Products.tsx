import { useSearchParams } from "react-router-dom";
import { ProductCard } from "../components/public";
import { EmptyState, ErrorState, Pager, Skeleton, useAsync } from "../components/ui";
import { get, qs } from "../lib/api";
import type { Product, PublicShop } from "../lib/types";

const LIMIT = 12;

export default function Products() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") ?? "";
  const category = sp.get("category") ?? "";
  const city = sp.get("city") ?? "";
  const shop = sp.get("shop") ?? "";
  const sort = sp.get("sort") ?? "newest";
  const inStock = sp.get("in_stock") === "true";
  const offset = Number(sp.get("offset") ?? 0);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    if (k !== "offset") n.delete("offset");
    setSp(n, { replace: true });
  };
  const filters = useAsync(() => get<{ product_categories: string[]; cities: string[] }>("/api/public/filters"), []);
  const shops = useAsync(() => get<{ items: PublicShop[] }>("/api/public/shops?limit=100"), []);
  const { data, loading, error, reload } = useAsync(
    () => get<{ total: number; items: Product[] }>(`/api/public/products${qs({ q, category, city, shop, in_stock: inStock, sort, limit: LIMIT, offset })}`),
    [q, category, city, shop, inStock, sort, offset],
  );
  const hasFilters = !!(q || category || city || shop || inStock);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-brand">Products</h1>
      <p className="mt-1 text-ink-soft">Search across every shop. Sort by price to compare.</p>

      <form className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="lg:col-span-2"><label htmlFor="p-q" className="sr-only">Search products</label><input id="p-q" className="input" placeholder="Search products" value={q} onChange={(e) => set("q", e.target.value)} /></div>
        <div><label htmlFor="p-cat" className="sr-only">Category</label>
          <select id="p-cat" className="input" value={category} onChange={(e) => set("category", e.target.value)}>
            <option value="">All categories</option>{filters.data?.product_categories.map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div><label htmlFor="p-shop" className="sr-only">Shop</label>
          <select id="p-shop" className="input" value={shop} onChange={(e) => set("shop", e.target.value)}>
            <option value="">All shops</option>{shops.data?.items.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select></div>
        <div><label htmlFor="p-city" className="sr-only">Location</label>
          <select id="p-city" className="input" value={city} onChange={(e) => set("city", e.target.value)}>
            <option value="">All locations</option>{filters.data?.cities.map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div><label htmlFor="p-sort" className="sr-only">Sort</label>
          <select id="p-sort" className="input" value={sort} onChange={(e) => set("sort", e.target.value)}>
            <option value="newest">Newest</option><option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option><option value="name">Name A–Z</option>
          </select></div>
      </form>
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input type="checkbox" className="h-4 w-4 accent-[#0B3D2E]" checked={inStock} onChange={(e) => set("in_stock", e.target.checked ? "true" : "")} /> Only show items in stock
      </label>

      <div className="mt-5" aria-live="polite">
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-60" />)}</div>
        ) : data && data.items.length === 0 ? (
          <EmptyState title={hasFilters ? "No products match" : "No products yet"} action={hasFilters ? <button className="btn-secondary" onClick={() => setSp({}, { replace: true })}>Clear filters</button> : undefined}>
            {hasFilters ? "Try another word, or remove a filter." : "Products appear here once shops publish them."}
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-ink-soft">{data!.total} product{data!.total === 1 ? "" : "s"}{q && <> for “{q}”</>}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data!.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            <Pager total={data!.total} limit={LIMIT} offset={offset} onChange={(o) => set("offset", String(o))} />
          </>
        )}
      </div>
    </div>
  );
}
