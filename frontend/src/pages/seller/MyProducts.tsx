import { useState, type FormEvent } from "react";
import { Badge, ConfirmDialog, EmptyState, ErrorState, ImageUpload, ProductImage, Skeleton, TextArea, TextField, Toggle, errMsg, useAsync, useToast } from "../../components/ui";
import { ApiError, del, get, patch, post } from "../../lib/api";
import { STOCK, rupees, unitLabel } from "../../lib/format";
import type { Product } from "../../lib/types";

type Draft = { id?: number; name: string; category: string; description: string; image_url: string | null; price: string; unit: string; quantity: string; available: boolean; published: boolean };
const EMPTY: Draft = { name: "", category: "", description: "", image_url: null, price: "", unit: "piece", quantity: "0", available: true, published: false };
const UNITS = ["piece", "kg", "g", "litre", "ml", "set", "pack", "dozen", "metre"];

export default function MyProducts() {
  const { data, loading, error, reload } = useAsync(() => get<Product[]>("/api/seller/products"), []);
  const shop = useAsync(() => get<{ can_publish_products: boolean; category: string }>("/api/seller/shop"), []);
  const canPublish = shop.data?.can_publish_products ?? true;
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [q, setQ] = useState("");

  const open = (p?: Product) => {
    setErrors({}); setFormError("");
    setDraft(p ? { id: p.id, name: p.name, category: p.category, description: p.description ?? "", image_url: p.image_url, price: String(p.price), unit: p.unit, quantity: String(p.quantity), available: p.available, published: p.published } : { ...EMPTY, category: shop.data?.category ?? "" });
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setErrors({}); setFormError("");
    const body = {
      name: draft.name.trim(), category: draft.category.trim() || null, description: draft.description.trim() || null, image_url: draft.image_url,
      price: Number(draft.price), unit: draft.unit, quantity: Number.parseInt(draft.quantity || "0", 10), available: draft.available, published: draft.published,
    };
    if (!Number.isFinite(body.price)) { setErrors({ price: "Enter a price, for example 120 or 49.50." }); setBusy(false); return; }
    try {
      if (draft.id) await patch(`/api/seller/products/${draft.id}`, body); else await post("/api/seller/products", body);
      toast.show(draft.id ? `Saved ${body.name}.` : body.published ? `${body.name} is now on the public site.` : `${body.name} saved as a draft.`);
      setDraft(null); reload();
    } catch (ex) {
      if (ex instanceof ApiError && Object.keys(ex.fields).length) setErrors(ex.fields);
      setFormError(errMsg(ex));
    } finally { setBusy(false); }
  };
  // Inline quick edits: price, stock, availability and publishing without opening the form.
  const quick = async (p: Product, patchBody: Partial<Product>, message: string, undoBody?: Partial<Product>) => {
    try {
      await patch(`/api/seller/products/${p.id}`, patchBody);
      reload();
      toast.show(message, undoBody ? { undo: async () => { await patch(`/api/seller/products/${p.id}`, undoBody); reload(); } } : {});
    } catch (e) { toast.show(errMsg(e), { tone: "error" }); reload(); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/seller/products/${toDelete.id}`); toast.show(`Deleted ${toDelete.name}.`); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };

  if (draft) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-extrabold">{draft.id ? `Edit ${draft.name || "product"}` : "Add a product"}</h1>
        <form onSubmit={save} className="mt-6 space-y-5" noValidate>
          <TextField label="Product name" required value={draft.name} error={errors.name} maxLength={160} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Category" value={draft.category} error={errors.category} hint="For example Pulses, Men, Audio." onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <TextField label="Price (₹)" required inputMode="decimal" value={draft.price} error={errors.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
              <div><label htmlFor="pu" className="label">Per</label><select id="pu" className="input" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
            </div>
          </div>
          <TextField label="Quantity in stock" inputMode="numeric" value={draft.quantity} error={errors.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value.replace(/\D/g, "") })} />
          <TextArea label="Description" value={draft.description} maxLength={2000} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <ImageUpload label="Product photo" value={draft.image_url} onChange={(v) => setDraft({ ...draft, image_url: v })} />
          <div className="space-y-3 rounded-card border border-line p-4">
            <Toggle label="Available to buy" hint="Turn off if you have it listed but cannot sell it right now." checked={draft.available} onChange={(v) => setDraft({ ...draft, available: v })} />
            <Toggle label="Show on the public site" hint={canPublish ? "Customers can see it once this is on." : "Publishing is switched off for your shop. Ask TECSO admin."} checked={draft.published} onChange={(v) => canPublish && setDraft({ ...draft, published: v })} />
          </div>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{formError}</p>}
          <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? "Saving…" : draft.id ? "Save changes" : "Add product"}</button><button type="button" className="btn-secondary" onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      </div>
    );
  }

  const list = (data ?? []).filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">My products</h1><p className="mt-1 text-sm text-ink-soft">Change a price or stock count right in the list. Changes show on the public site straight away.</p></div>
        <button className="btn-primary" onClick={() => open()}>Add product</button>
      </div>
      {data && data.length > 0 && <div className="mb-4 max-w-xs"><label htmlFor="mp-q" className="sr-only">Search my products</label><input id="mp-q" className="input" placeholder="Search my products" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-64" /> : data!.length === 0 ? (
        <EmptyState title="Add your first product" action={<button className="btn-primary" onClick={() => open()}>Add product</button>}>Products stay hidden until you switch on “Show on the public site”.</EmptyState>
      ) : list.length === 0 ? <EmptyState title="No product matches that search" /> : (
        <ul className="space-y-3">
          {list.map((p) => (
            <li key={p.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <ProductImage src={p.image_url} name={p.name} className="h-16 w-16 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{p.name}</span><Badge tone={p.published ? "green" : "gray"}>{p.published ? "On public site" : "Draft"}</Badge>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STOCK[p.stock_status].cls}`}>{STOCK[p.stock_status].label}</span></p>
                <p className="text-sm text-ink-soft">{p.category} · {rupees(p.price)}{unitLabel(p.unit) || " each"}</p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <InlineNumber label="Price (₹)" value={p.price} step="0.01" onSave={(v) => quick(p, { price: v }, `Price of ${p.name} is now ${rupees(v)}.`, { price: p.price })} />
                <InlineNumber label="Stock" value={p.quantity} step="1" integer onSave={(v) => quick(p, { quantity: v }, `${p.name}: ${v} in stock.`, { quantity: p.quantity })} />
                <button className="btn-secondary btn-sm" onClick={() => quick(p, { available: !p.available }, p.available ? `${p.name} marked unavailable.` : `${p.name} is available again.`, { available: p.available })}>{p.available ? "Mark unavailable" : "Mark available"}</button>
                <button className="btn-secondary btn-sm" disabled={!canPublish && !p.published} onClick={() => quick(p, { published: !p.published }, p.published ? `${p.name} is hidden from the public.` : `${p.name} is now on the public site.`, { published: p.published })}>{p.published ? "Unpublish" : "Publish"}</button>
                <button className="btn-secondary btn-sm" onClick={() => open(p)} aria-label={`Edit ${p.name}`}>Edit</button>
                <button className="btn-danger btn-sm" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {toDelete && <ConfirmDialog title={`Delete ${toDelete.name}?`} confirmLabel="Delete product" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>It will be removed from your shop for good. To keep it but stop customers seeing it, use <strong>Unpublish</strong>.</ConfirmDialog>}
    </>
  );
}

function InlineNumber({ label, value, step, integer, onSave }: { label: string; value: number; step: string; integer?: boolean; onSave: (v: number) => void }) {
  const [v, setV] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) { setPrev(value); setV(String(value)); }
  const commit = () => {
    const n = integer ? Number.parseInt(v, 10) : Number(v);
    if (!Number.isFinite(n) || n < 0) return setV(String(value));
    if (n !== value) onSave(n);
  };
  const id = `in-${label}-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <div className="w-24"><label htmlFor={id} className="mb-1 block text-xs font-semibold text-ink-soft">{label}</label>
      <input id={id} className="input !py-1.5" inputMode="decimal" step={step} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur())} /></div>
  );
}
