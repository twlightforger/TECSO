import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { Badge, ErrorState, Skeleton, Stars, useAsync } from "../../components/ui";
import { get } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { Overview } from "../../lib/types";

function Kpi({ label, value, note, to, tone }: { label: string; value: string | number; note: string; to: string; tone?: "warn" }) {
  return (
    <Link to={to} className={`card block p-4 transition-shadow hover:shadow-md ${tone === "warn" ? "border-amber-300 bg-amber-50" : ""}`}>
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-ink-soft">{note}</p>
    </Link>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(() => get<Overview>("/api/admin/overview"), []);
  const asOf = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date());
  if (error) return <><PageHeader title="Marketplace overview" /><ErrorState message={error} onRetry={reload} /></>;
  const max = Math.max(1, ...(data?.categories.map((c) => c.shops) ?? [1]));
  return (
    <>
      <PageHeader title="Marketplace overview">All figures are live, as of {asOf}.</PageHeader>
      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : (
        <>
          {data.reviews.pending > 0 && (
            <Link to="/admin/reviews?status=pending" className="mb-4 flex items-center justify-between rounded-card border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100">
              <span>{data.reviews.pending} review{data.reviews.pending === 1 ? "" : "s"} waiting for your approval</span><span>Review now</span>
            </Link>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Active shops" value={data.shops.active} note={`${data.shops.total} in total, ${data.shops.inactive} inactive`} to="/admin/shops" />
            <Kpi label="Published products" value={data.products.published} note={`${data.products.total} in total, ${data.products.out_of_stock} out of stock`} to="/admin/products" />
            <Kpi label="Average rating" value={data.avg_rating ? data.avg_rating.toFixed(1) : "–"} note={`${data.reviews.approved} approved reviews`} to="/admin/reviews?status=approved" />
            <Kpi label="Seller accounts" value={data.sellers} note={`${data.templates} shop templates`} to="/admin/sellers" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-5" aria-labelledby="cat-h">
              <h2 id="cat-h" className="text-lg font-bold">How many shops per category?</h2>
              {data.categories.length === 0 ? <p className="mt-3 text-sm text-ink-soft">No shops yet. <Link className="font-semibold text-brand underline" to="/admin/shops/new">Add the first shop</Link> to see categories here.</p> : (
                <ul className="mt-4 space-y-3">
                  {data.categories.map((c) => (
                    <li key={c.category}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{c.category}</span><span className="tabular-nums text-ink-soft">{c.shops}</span></div>
                      <div className="h-2.5 rounded bg-line" role="img" aria-label={`${c.category}: ${c.shops} shops`}><div className="h-full rounded bg-brand" style={{ width: `${(c.shops / max) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5" aria-labelledby="top-h">
              <h2 id="top-h" className="text-lg font-bold">Which shops are rated highest?</h2>
              {data.top_shops.length === 0 ? <p className="mt-3 text-sm text-ink-soft">No approved reviews yet. Ratings appear after you approve customer reviews.</p> : (
                <ol className="mt-3 divide-y divide-line">
                  {data.top_shops.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <Link to={`/shops/${s.slug}`} target="_blank" className="font-semibold hover:underline">{s.name}</Link>
                      <span className="inline-flex items-center gap-2"><Stars value={s.avg_rating} size={14} /><span className="tabular-nums font-semibold">{s.avg_rating.toFixed(1)}</span><span className="text-xs text-ink-faint">({s.review_count})</span></span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <section className="mt-6" aria-labelledby="rec-h">
            <div className="mb-3 flex items-center justify-between"><h2 id="rec-h" className="text-lg font-bold">Latest reviews</h2><Link to="/admin/reviews" className="text-sm font-semibold text-brand hover:underline">Moderate reviews</Link></div>
            {data.recent_reviews.length === 0 ? <p className="text-sm text-ink-soft">No reviews yet.</p> : (
              <div className="table-wrap"><table>
                <thead><tr><th>Shop</th><th>Rating</th><th>Review</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>{data.recent_reviews.map((r) => (
                  <tr key={r.id}><td className="font-medium">{r.shop_name}</td><td><Stars value={r.rating} size={13} /></td>
                    <td className="max-w-xs truncate text-ink-soft">{r.comment || "–"}</td>
                    <td><Badge tone={r.status === "approved" ? "green" : r.status === "pending" ? "amber" : "gray"}>{r.status}</Badge></td>
                    <td className="whitespace-nowrap text-ink-soft">{dateLabel(r.created_at)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </>
  );
}
