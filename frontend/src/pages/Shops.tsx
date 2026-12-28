import { useSearchParams } from "react-router-dom";
import { ShopCard } from "../components/public";
import { EmptyState, ErrorState, Pager, Skeleton, useAsync } from "../components/ui";
import { get, qs } from "../lib/api";
import type { PublicShop } from "../lib/types";

const LIMIT = 12;

export default function Shops() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") ?? "";
  const category = sp.get("category") ?? "";
  const city = sp.get("city") ?? "";
  const sort = sp.get("sort") ?? "name";
  const offset = Number(sp.get("offset") ?? 0);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    if (k !== "offset") n.delete("offset");
    setSp(n, { replace: true });
  };
  const filters = useAsync(() => get<{ shop_categories: string[]; cities: string[] }>("/api/public/filters"), []);
  const { data, loading, error, reload } = useAsync(
    () => get<{ total: number; items: PublicShop[] }>(`/api/public/shops${qs({ q, category, city, sort, limit: LIMIT, offset })}`),
    [q, category, city, sort, offset],
  );
  const hasFilters = !!(q || category || city);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-brand">Local shops</h1>
      <p className="mt-1 text-ink-soft">Find a shop by name, category or area.</p>

      <form className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]" role="search" onSubmit={(e) => e.preventDefault()}>
        <div><label htmlFor="s-q" className="sr-only">Search shops</label><input id="s-q" className="input" placeholder="Search shops" value={q} onChange={(e) => set("q", e.target.value)} /></div>
        <div><label htmlFor="s-cat" className="sr-only">Category</label>
          <select id="s-cat" className="input" value={category} onChange={(e) => set("category", e.target.value)}>
            <option value="">All categories</option>{filters.data?.shop_categories.map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div><label htmlFor="s-city" className="sr-only">Location</label>
          <select id="s-city" className="input" value={city} onChange={(e) => set("city", e.target.value)}>
            <option value="">All locations</option>{filters.data?.cities.map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div><label htmlFor="s-sort" className="sr-only">Sort</label>
          <select id="s-sort" className="input" value={sort} onChange={(e) => set("sort", e.target.value)}>
            <option value="name">Name A–Z</option><option value="rating">Best rated</option><option value="newest">Newest</option>
          </select></div>
      </form>

      <div className="mt-6" aria-live="polite">
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)}</div>
        ) : data && data.items.length === 0 ? (
          <EmptyState title={hasFilters ? "No shops match these filters" : "No shops yet"}
            action={hasFilters ? <button className="btn-secondary" onClick={() => setSp({}, { replace: true })}>Clear filters</button> : undefined}>
            {hasFilters ? "Try a different spelling, or remove a filter." : "Shops appear here once the TECSO team adds them."}
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-ink-soft">{data!.total} shop{data!.total === 1 ? "" : "s"}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data!.items.map((s) => <ShopCard key={s.slug} shop={s} />)}</div>
            <Pager total={data!.total} limit={LIMIT} offset={offset} onChange={(o) => set("offset", String(o))} />
          </>
        )}
      </div>
    </div>
  );
}
