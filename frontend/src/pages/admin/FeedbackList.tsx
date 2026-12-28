import { useState } from "react";
import { PageHeader } from "../../components/AdminLayout";
import { ConfirmDialog, EmptyState, ErrorState, Skeleton, Stars, errMsg, useAsync, useToast } from "../../components/ui";
import { del, get } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { Feedback } from "../../lib/types";

export default function FeedbackList() {
  const { data, loading, error, reload } = useAsync(() => get<Feedback[]>("/api/admin/feedback"), []);
  const toast = useToast();
  const [toDelete, setToDelete] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/admin/feedback/${toDelete.id}`); toast.show("Feedback deleted."); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };
  const rated = data?.filter((f) => f.rating) ?? [];
  const avg = rated.length ? rated.reduce((a, f) => a + (f.rating ?? 0), 0) / rated.length : 0;
  return (
    <>
      <PageHeader title="Customer feedback">Messages about TECSO itself, sent from the Feedback page. Shop reviews are under Reviews.</PageHeader>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-48" /> : data!.length === 0 ? (
        <EmptyState title="No feedback yet">Messages from visitors will appear here.</EmptyState>
      ) : (
        <>
          {rated.length > 0 && <p className="mb-4 inline-flex items-center gap-2 text-sm text-ink-soft"><Stars value={avg} /> <strong className="tabular-nums text-ink">{avg.toFixed(1)}</strong> average from {rated.length} rating{rated.length === 1 ? "" : "s"}</p>}
          <ul className="space-y-3">
            {data!.map((f) => (
              <li key={f.id} className="card flex items-start justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{f.name}</span>{f.rating && <Stars value={f.rating} size={14} />}<span className="text-xs text-ink-faint">{dateLabel(f.created_at)}</span></p>
                  <p className="mt-1 whitespace-pre-line text-sm">{f.message}</p>
                  {f.contact && <p className="mt-1 text-xs text-ink-soft">Contact: {f.contact}</p>}
                </div>
                <button className="btn-danger btn-sm shrink-0" onClick={() => setToDelete(f)} aria-label={`Delete feedback from ${f.name}`}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {toDelete && <ConfirmDialog title="Delete this feedback?" confirmLabel="Delete feedback" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>The message from {toDelete.name} will be removed for good.</ConfirmDialog>}
    </>
  );
}
