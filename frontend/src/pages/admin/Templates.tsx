import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import SettingsFields, { DEFAULT_SETTINGS } from "../../components/SettingsFields";
import { ConfirmDialog, EmptyState, ErrorState, Skeleton, TextArea, TextField, errMsg, useAsync, useToast } from "../../components/ui";
import { ApiError, del, get, post, put } from "../../lib/api";
import type { ShopSettings, Template } from "../../lib/types";

type Draft = { id?: number; name: string; category: string; description: string; settings: ShopSettings };

export default function Templates() {
  const { data, loading, error, reload } = useAsync(() => get<Template[]>("/api/admin/templates"), []);
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<Template | null>(null);

  const open = (t?: Template) => {
    setErrors({}); setFormError("");
    setDraft(t ? { id: t.id, name: t.name, category: t.category, description: t.description ?? "", settings: t.settings } : { name: "", category: "", description: "", settings: DEFAULT_SETTINGS });
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setErrors({}); setFormError("");
    const body = { name: draft.name.trim(), category: draft.category.trim(), description: draft.description.trim() || null, settings: draft.settings };
    try {
      if (draft.id) await put(`/api/admin/templates/${draft.id}`, body); else await post("/api/admin/templates", body);
      toast.show(draft.id ? `Saved ${body.name}. Existing shops keep their own settings.` : `Created template ${body.name}.`);
      setDraft(null); reload();
    } catch (ex) {
      if (ex instanceof ApiError && Object.keys(ex.fields).length) setErrors(ex.fields);
      setFormError(errMsg(ex));
    } finally { setBusy(false); }
  };
  const duplicate = async (t: Template) => {
    try { const c = await post<Template>(`/api/admin/templates/${t.id}/duplicate`); toast.show(`Created ${c.name}.`); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/admin/templates/${toDelete.id}`); toast.show(`Deleted template ${toDelete.name}.`); setToDelete(null); reload(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };

  if (draft) {
    return (
      <>
        <PageHeader title={draft.id ? `Edit template: ${draft.name}` : "New template"}>Templates fill in a new shop's category, appearance and settings. Changing one does not change shops already created.</PageHeader>
        <form onSubmit={save} className="max-w-4xl space-y-6" noValidate>
          <div className="card space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Template name" required value={draft.name} error={errors.name} placeholder="e.g. Pharmacy" maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <TextField label="Shop category" required value={draft.category} error={errors.category} hint="Shops created from this template start with this category." maxLength={60} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
            </div>
            <TextArea label="Description" value={draft.description} maxLength={300} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </div>
          <div className="card p-5"><SettingsFields value={draft.settings} onChange={(s) => setDraft({ ...draft, settings: s })} showStatus={false} /></div>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{formError}</p>}
          <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save template"}</button><button type="button" className="btn-secondary" onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Shop templates" action={<button className="btn-primary" onClick={() => open()}>New template</button>}>
        Save standard settings once per type of shop, then add new shops in a minute.
      </PageHeader>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-48" /> : data!.length === 0 ? (
        <EmptyState title="No templates yet" action={<button className="btn-primary" onClick={() => open()}>Create the first template</button>}>
          Create one for each kind of shop, for example Grocery, Clothing or Pharmacy.
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data!.map((t) => (
            <article key={t.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-lg font-bold">{t.name}</h2><p className="text-sm text-ink-soft">{t.category}</p></div>
                <div className="flex shrink-0 gap-1" aria-hidden><span className="h-5 w-5 rounded-full border border-line" style={{ background: t.settings.primary_color }} /><span className="h-5 w-5 rounded-full border border-line" style={{ background: t.settings.secondary_color }} /></div>
              </div>
              {t.description && <p className="mt-2 text-sm text-ink-soft">{t.description}</p>}
              <p className="mt-3 text-xs text-ink-faint">{t.settings.theme} theme · {t.settings.product_display_style} view · {t.shops_using ?? 0} shop{t.shops_using === 1 ? "" : "s"} created from it</p>
              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                <Link to={`/admin/shops/new?template=${t.id}`} className="btn-primary btn-sm">Use for new shop</Link>
                <button className="btn-secondary btn-sm" onClick={() => open(t)}>Edit</button>
                <button className="btn-secondary btn-sm" onClick={() => duplicate(t)}>Duplicate</button>
                <button className="btn-danger btn-sm" onClick={() => setToDelete(t)} aria-label={`Delete template ${t.name}`}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {toDelete && (
        <ConfirmDialog title={`Delete template ${toDelete.name}?`} confirmLabel="Delete template" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          {toDelete.shops_using ? `${toDelete.shops_using} shop${toDelete.shops_using === 1 ? " was" : "s were"} created from it. They keep their current settings.` : "No shops use it."} You can't undo this.
        </ConfirmDialog>
      )}
    </>
  );
}
