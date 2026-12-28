import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Skeleton, Stars, errMsg, useAsync, useToast } from "../../components/ui";
import { del, get, patch, qs } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { Review } from "../../lib/types";
import { useState } from "react";

const TABS: [string, string][] = [["", "All"], ["pending", "Waiting for approval"], ["approved", "Public"], ["hidden", "Hidden"]];
type St = "pending" | "approved" | "hidden";

export default function Reviews() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") ?? "";
  const { data, loading, error, reload } = useAsync(() => get<Review[]>(`/api/admin/reviews${qs({ status })}`), [status]);
  const toast = useToast();
  const [toDelete, setToDelete] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);

  const setStatus = async (r: Review, next: St, announce = true) => {
    const prev = r.status as St;
    try {
      await patch(`/api/admin/reviews/${r.id}`, { status: next });
      reload();
      if (announce) toast.show(next === "approved" ? `Review by ${r.customer_name} is now public.` : next === "hidden" ? `Review by ${r.customer_name} is hidden.` : "Review moved back to waiting.", { undo: () => setStatus(r, prev, false) });
    } catch (e) { toast.show(errMsg(e), { tone: "error" }); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/admin/reviews/${toDelete.id}`); toast.show("Review deleted."); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Reviews">New reviews stay private until you approve them. Hide spam or abuse; hidden reviews can be restored.</PageHeader>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Review status">
        {TABS.map(([v, label]) => (
          <button key={v} role="tab" aria-selected={status === v} onClick={() => { const n = new URLSearchParams(); if (v) n.set("status", v); setSp(n, { replace: true }); }}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${status === v ? "border-brand bg-brand text-white" : "border-line bg-white hover:bg-chalk"}`}>{label}</button>
        ))}
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-64" /> : data!.length === 0 ? (
        <EmptyState title={status === "pending" ? "Nothing waiting for approval" : "No reviews here"}>{status === "pending" ? "New customer reviews will show up here." : "Reviews appear once customers submit them from a shop page."}</EmptyState>
      ) : (
        <ul className="space-y-3">
          {data!.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{r.customer_name}</span><Stars value={r.rating} size={14} />
                    <Badge tone={r.status === "approved" ? "green" : r.status === "pending" ? "amber" : "gray"}>{r.status === "approved" ? "public" : r.status}</Badge></p>
                  <p className="text-xs text-ink-soft">{r.shop_name}{r.product_name ? ` · ${r.product_name}` : ""} · {dateLabel(r.created_at)}</p>
                  <p className="mt-2 whitespace-pre-line text-sm">{r.comment || <span className="text-ink-faint">No written comment</span>}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.status !== "approved" && <button className="btn-primary btn-sm" onClick={() => setStatus(r, "approved")} aria-label={`Approve review by ${r.customer_name}`}>Approve</button>}
                  {r.status !== "hidden" && <button className="btn-secondary btn-sm" onClick={() => setStatus(r, "hidden")} aria-label={`Hide review by ${r.customer_name}`}>Hide</button>}
                  <button className="btn-danger btn-sm" onClick={() => setToDelete(r)} aria-label={`Delete review by ${r.customer_name}`}>Delete</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {toDelete && (
        <ConfirmDialog title="Delete this review?" confirmLabel="Delete review" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          The review by {toDelete.customer_name} for {toDelete.shop_name} will be removed for good. To keep a record, use <strong>Hide</strong>.
        </ConfirmDialog>
      )}
    </>
  );
}
