import { EmptyState, ErrorState, Skeleton, Stars, useAsync } from "../../components/ui";
import { get } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { Review } from "../../lib/types";

export default function MyReviews() {
  const { data, loading, error, reload } = useAsync(() => get<{ avg_rating: number; review_count: number; items: Review[] }>("/api/seller/reviews"), []);
  return (
    <>
      <h1 className="text-2xl font-extrabold">Customer reviews</h1>
      <p className="mt-1 text-sm text-ink-soft">Public reviews of your shop. TECSO admin checks new reviews before they appear.</p>
      <div className="mt-6">
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-48" /> : data!.items.length === 0 ? (
          <EmptyState title="No reviews yet">Share your shop page with customers and ask them to leave a review.</EmptyState>
        ) : (
          <>
            <p className="mb-4 flex items-center gap-2"><Stars value={data!.avg_rating} size={20} /><strong className="font-display text-2xl tabular-nums">{data!.avg_rating.toFixed(1)}</strong><span className="text-sm text-ink-soft">from {data!.review_count} review{data!.review_count === 1 ? "" : "s"}</span></p>
            <ul className="space-y-3">
              {data!.items.map((r) => (
                <li key={r.id} className="card p-4">
                  <div className="flex items-center justify-between"><span className="font-semibold">{r.customer_name}</span><span className="text-xs text-ink-faint">{dateLabel(r.created_at)}</span></div>
                  <Stars value={r.rating} size={14} />
                  {r.product_name && <p className="mt-1 text-xs text-ink-soft">About {r.product_name}</p>}
                  {r.comment && <p className="mt-2 whitespace-pre-line text-sm">{r.comment}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
