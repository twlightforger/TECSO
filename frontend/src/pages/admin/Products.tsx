import { useState } from "react";
import { PageHeader } from "../../components/AdminLayout";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Skeleton, errMsg, useAsync, useToast } from "../../components/ui";
import { del, get, patch, qs } from "../../lib/api";
import { STOCK, rupees, unitLabel } from "../../lib/format";
import type { AdminShop, Product } from "../../lib/types";

export default function AdminProducts() {
  const [q, setQ] = useState("");
  const [shopId, setShopId] = useState("");
  const [published, setPublished] = useState("");
  const shops = useAsync(() => get<AdminShop[]>("/api/admin/shops"), []);
  const { data, loading, error, reload } = useAsync(
    () => get<Product[]>(`/api/admin/products${qs({ q, shop_id: shopId, published })}`), [q, shopId, published]);
  const toast = useToast();
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);

  const setPub = async (p: Product, next: boolean, announce = true) => {
    try {
      await patch(`/api/admin/products/${p.id}`, { published: next });
      reload();
      if (announce) toast.show(next ? `${p.name} is now public.` : `${p.name} is hidden from the public.`, { undo: () => setPub(p, !next, false) });
    } catch (e) { toast.show(errMsg(e), { tone: "error" }); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/admin/products/${toDelete.id}`); toast.show(`Deleted ${toDelete.name}.`); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };
  const filtered = !!(q || shopId || published);

  return (
    <>
      <PageHeader title="Products">Every product across all shops. Hide a product from the public without deleting it.</PageHeader>
      <div className="mb-4 flex flex-wrap gap-3" role="search">
        <div className="w-full sm:w-64"><label htmlFor="ap-q" className="sr-only">Search products</label><input id="ap-q" className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div><label htmlFor="ap-s" className="sr-only">Shop</label><select id="ap-s" className="input" value={shopId} onChange={(e) => setShopId(e.target.value)}><option value="">All shops</option>{shops.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label htmlFor="ap-p" className="sr-only">Visibility</label><select id="ap-p" className="input" value={published} onChange={(e) => setPublished(e.target.value)}><option value="">Public and hidden</option><option value="true">Public only</option><option value="false">Hidden only</option></select></div>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-64" /> : data!.length === 0 ? (
        <EmptyState title={filtered ? "No products match" : "No products yet"} action={filtered ? <button className="btn-secondary" onClick={() => { setQ(""); setShopId(""); setPublished(""); }}>Clear filters</button> : undefined}>
          {filtered ? "Try a different search or clear the filters." : "Products appear here once sellers add them."}
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Product</th><th>Shop</th><th>Price</th><th>Stock</th><th>Visibility</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data!.map((p) => (
                <tr key={p.id}>
                  <td><p className="font-semibold">{p.name}</p><p className="text-xs text-ink-soft">{p.category}</p></td>
                  <td>{p.shop_name}</td>
                  <td className="whitespace-nowrap tabular-nums">{rupees(p.price)}<span className="text-xs text-ink-soft">{unitLabel(p.unit)}</span></td>
                  <td><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STOCK[p.stock_status].cls}`}>{STOCK[p.stock_status].label}</span> <span className="text-xs tabular-nums text-ink-soft">{p.quantity}</span></td>
                  <td><Badge tone={p.published ? "green" : "gray"}>{p.published ? "Public" : "Hidden"}</Badge></td>
                  <td><div className="flex justify-end gap-1.5">
                    <button className="btn-secondary btn-sm" onClick={() => setPub(p, !p.published)} aria-label={`${p.published ? "Hide" : "Publish"} ${p.name}`}>{p.published ? "Hide" : "Publish"}</button>
                    <button className="btn-danger btn-sm" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}>Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toDelete && (
        <ConfirmDialog title={`Delete ${toDelete.name}?`} confirmLabel="Delete product" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          This removes it from {toDelete.shop_name} for good. If you only want to take it off the public site, use <strong>Hide</strong> instead.
        </ConfirmDialog>
      )}
    </>
  );
}
