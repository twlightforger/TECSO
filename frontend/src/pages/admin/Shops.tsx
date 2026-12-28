import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { Badge, ConfirmDialog, EmptyState, ErrorState, ShopMark, Skeleton, Stars, errMsg, useAsync, useToast } from "../../components/ui";
import { del, get, patch, qs } from "../../lib/api";
import type { AdminShop } from "../../lib/types";

export default function AdminShops() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const { data, loading, error, reload } = useAsync(() => get<AdminShop[]>(`/api/admin/shops${qs({ q, status })}`), [q, status]);
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<AdminShop | null>(null);

  const setShopStatus = async (s: AdminShop, next: "active" | "inactive", announce = true) => {
    setBusy(s.id);
    try {
      await patch(`/api/admin/shops/${s.id}/status`, { status: next });
      reload();
      if (announce)
        toast.show(next === "inactive" ? `${s.name} is now hidden from the public.` : `${s.name} is live again.`, {
          undo: () => setShopStatus(s, next === "inactive" ? "active" : "inactive", false),
        });
    } catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(null); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(toDelete.id);
    try { await del(`/api/admin/shops/${toDelete.id}`); toast.show(`Deleted ${toDelete.name}.`); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(null); }
  };

  return (
    <>
      <PageHeader title="Manage shops" action={<Link to="/admin/shops/new" className="btn-primary">Add new shop</Link>}>
        Edit shop details, switch shops on or off, or start a new shop from an existing one.
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3" role="search">
        <div className="w-full sm:w-72"><label htmlFor="as-q" className="sr-only">Search shops</label><input id="as-q" className="input" placeholder="Search by name, owner, ID or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div><label htmlFor="as-st" className="sr-only">Status</label><select id="as-st" className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-64" /> : data!.length === 0 ? (
        <EmptyState title={q || status ? "No shops match" : "No shops yet"} action={!q && !status ? <Link to="/admin/shops/new" className="btn-primary">Add the first shop</Link> : undefined}>
          {q || status ? "Try a different search or clear the status filter." : "Create a shop to give it a public page and a seller dashboard."}
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Shop</th><th>ID</th><th>Category</th><th>Seller login</th><th>Products</th><th>Rating</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data!.map((s) => (
                <tr key={s.id} className={s.status === "inactive" ? "bg-chalk/60" : ""}>
                  <td><div className="flex items-center gap-3"><ShopMark name={s.name} logo={s.logo_url} color={s.primary_color} size={36} />
                    <div><p className="font-semibold">{s.name}</p><p className="text-xs text-ink-soft">{s.owner_name} · {s.city}</p></div></div></td>
                  <td className="whitespace-nowrap font-mono text-xs">{s.shop_code}</td>
                  <td>{s.category}</td>
                  <td>{s.seller ? <span className="text-xs"><span className="font-mono">{s.seller.username}</span> {!s.seller.login_enabled && <Badge tone="red">disabled</Badge>}</span> : <Link to="/admin/sellers" className="text-xs font-semibold text-red-700 underline">No seller</Link>}</td>
                  <td className="tabular-nums">{s.product_count ?? 0}</td>
                  <td>{s.review_count ? <span className="inline-flex items-center gap-1"><Stars value={s.avg_rating} size={12} /><span className="tabular-nums text-xs">{s.avg_rating.toFixed(1)}</span></span> : <span className="text-xs text-ink-faint">–</span>}</td>
                  <td><Badge tone={s.status === "active" ? "green" : "gray"}>{s.status === "active" ? "Active" : "Inactive"}</Badge></td>
                  <td>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link className="btn-secondary btn-sm" to={`/admin/shops/${s.id}`} aria-label={`Edit ${s.name}`}>Edit</Link>
                      <Link className="btn-secondary btn-sm" to={`/shops/${s.slug}`} target="_blank" aria-label={`View ${s.name} public page`}>View</Link>
                      <Link className="btn-secondary btn-sm" to={`/admin/shops/new?from=${s.id}`} aria-label={`Duplicate ${s.name} settings into a new shop`}>Duplicate</Link>
                      <button className="btn-secondary btn-sm" disabled={busy === s.id} onClick={() => setShopStatus(s, s.status === "active" ? "inactive" : "active")} aria-label={`${s.status === "active" ? "Deactivate" : "Activate"} ${s.name}`}>
                        {s.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                      <button className="btn-danger btn-sm" onClick={() => setToDelete(s)} aria-label={`Delete ${s.name}`}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toDelete && (
        <ConfirmDialog title={`Delete ${toDelete.name}?`} confirmLabel="Delete shop permanently" typeToConfirm={toDelete.name} busy={busy === toDelete.id} onConfirm={remove} onCancel={() => setToDelete(null)}>
          This permanently removes the shop, its {toDelete.product_count ?? 0} product{toDelete.product_count === 1 ? "" : "s"}, {toDelete.review_count} approved review{toDelete.review_count === 1 ? "" : "s"} and the seller login <span className="font-mono">{toDelete.seller?.username ?? "(none)"}</span>. It cannot be undone.
          <span className="mt-2 block">If you only want to hide it, use <strong>Deactivate</strong> instead.</span>
        </ConfirmDialog>
      )}
    </>
  );
}
