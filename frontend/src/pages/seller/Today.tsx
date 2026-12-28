import { Link } from "react-router-dom";
import { ErrorState, Skeleton, Stars, useAsync } from "../../components/ui";
import { get } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { Product, Review } from "../../lib/types";

type Dash = {
  shop: { name: string; slug: string; shop_code: string; can_publish_products: boolean };
  products: { total: number; published: number; drafts: number; out_of_stock: number };
  avg_rating: number; review_count: number; pending_reviews: number;
  low_stock: Product[]; recent_reviews: Review[];
};

export default function Today() {
  const { data, loading, error, reload } = useAsync(() => get<Dash>("/api/seller/dashboard"), []);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-32" /><Skeleton className="h-48" /></div>;
  const needs = data.low_stock;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Welcome back</h1>
        <p className="mt-1 text-ink-soft">{data.shop.name} · Shop ID {data.shop.shop_code}</p>
      </div>
      {!data.shop.can_publish_products && (
        <p role="status" className="rounded-card border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">Publishing is switched off for your shop, so new products stay as drafts. Ask TECSO admin to turn it on.</p>
      )}
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["On the public site", data.products.published, "/seller/products"],
          ["Drafts", data.products.drafts, "/seller/products"],
          ["Out of stock", data.products.out_of_stock, "/seller/products"],
          ["Customer reviews", data.review_count, "/seller/reviews"],
        ].map(([label, v, to]) => (
          <Link key={label as string} to={to as string} className="card block p-4 hover:bg-chalk">
            <dt className="text-sm text-ink-soft">{label}</dt><dd className="mt-1 font-display text-3xl font-extrabold tabular-nums">{v}</dd>
          </Link>
        ))}
      </dl>

      <section aria-labelledby="restock-h">
        <div className="mb-3 flex items-end justify-between"><h2 id="restock-h" className="text-xl font-bold">Which items need restocking?</h2><Link to="/seller/products" className="text-sm font-semibold text-brand hover:underline">Update stock</Link></div>
        {needs.length === 0 ? <p className="rounded-card border border-line bg-chalk/60 px-4 py-6 text-sm text-ink-soft">Everything has more than 5 in stock.</p> : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {needs.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm"><span className="font-semibold">{p.name}</span>
                <span className={p.quantity === 0 ? "font-semibold text-red-700" : "text-amber-800"}>{p.quantity === 0 ? "Sold out" : `${p.quantity} left`}</span></li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="rev-h">
        <div className="mb-3 flex items-end justify-between"><h2 id="rev-h" className="text-xl font-bold">What are customers saying?</h2><Link to="/seller/reviews" className="text-sm font-semibold text-brand hover:underline">All reviews</Link></div>
        {data.review_count > 0 && <p className="mb-3 flex items-center gap-2 text-sm text-ink-soft"><Stars value={data.avg_rating} /> <strong className="tabular-nums text-ink">{data.avg_rating.toFixed(1)}</strong> from {data.review_count} review{data.review_count === 1 ? "" : "s"}{data.pending_reviews > 0 && <> · {data.pending_reviews} waiting for TECSO approval</>}</p>}
        {data.recent_reviews.length === 0 ? <p className="rounded-card border border-line bg-chalk/60 px-4 py-6 text-sm text-ink-soft">No public reviews yet. Share your shop page with customers to get your first one.</p> : (
          <ul className="space-y-3">{data.recent_reviews.map((r) => (
            <li key={r.id} className="card p-4"><div className="flex items-center justify-between"><span className="font-semibold">{r.customer_name}</span><span className="text-xs text-ink-faint">{dateLabel(r.created_at)}</span></div><Stars value={r.rating} size={14} />{r.comment && <p className="mt-1 text-sm">{r.comment}</p>}</li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}
