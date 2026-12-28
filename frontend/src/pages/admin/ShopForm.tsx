import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import SettingsFields, { DEFAULT_SETTINGS } from "../../components/SettingsFields";
import { ErrorState, ImageUpload, SelectField, Skeleton, TextArea, TextField, Toggle, errMsg, useAsync, useToast } from "../../components/ui";
import { ApiError, get, patch, post } from "../../lib/api";
import type { AdminShop, ShopSettings, Template } from "../../lib/types";

type Form = {
  name: string; owner_name: string; category: string; description: string; logo_url: string | null; banner_url: string | null;
  phone: string; whatsapp: string; email: string;
  address: string; city: string; district: string; state: string; pin_code: string; maps_url: string;
  seller_username: string; seller_password: string; seller_enabled: boolean;
  settings: ShopSettings; template_id: string; save_template: boolean; template_name: string;
};

const EMPTY: Form = {
  name: "", owner_name: "", category: "", description: "", logo_url: null, banner_url: null, phone: "", whatsapp: "", email: "",
  address: "", city: "", district: "", state: "Tamil Nadu", pin_code: "", maps_url: "",
  seller_username: "", seller_password: "", seller_enabled: true,
  settings: DEFAULT_SETTINGS, template_id: "", save_template: false, template_name: "",
};

const blank = (v: string) => (v.trim() === "" ? null : v.trim());

function fromShop(s: AdminShop): Form {
  return {
    ...EMPTY, name: s.name, owner_name: s.owner_name, category: s.category, description: s.description ?? "", logo_url: s.logo_url, banner_url: s.banner_url,
    phone: s.phone, whatsapp: s.whatsapp ?? "", email: s.email ?? "", address: s.address, city: s.city, district: s.district, state: s.state,
    pin_code: s.pin_code, maps_url: s.maps_url ?? "",
    settings: {
      theme: s.theme, primary_color: s.primary_color, secondary_color: s.secondary_color, product_display_style: s.product_display_style,
      opening_hours: s.opening_hours, contact_visibility: s.contact_visibility, can_publish_products: s.can_publish_products, status: s.status,
    },
  };
}

export default function ShopForm() {
  const { id } = useParams();
  const editing = !!id;
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState<Form>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<AdminShop | null>(null);
  const [fromName, setFromName] = useState("");

  const templates = useAsync(() => (editing ? Promise.resolve([] as Template[]) : get<Template[]>("/api/admin/templates")), [editing]);
  const existing = useAsync(() => (editing ? get<AdminShop>(`/api/admin/shops/${id}`) : Promise.resolve(null)), [id]);

  useEffect(() => { if (existing.data) setF(fromShop(existing.data)); }, [existing.data]);

  // ?template=ID pre-selects a template; ?from=ID copies the appearance + settings of an existing shop.
  useEffect(() => {
    if (editing || !templates.data) return;
    const t = sp.get("template");
    if (t) applyTemplate(t, templates.data);
    const from = sp.get("from");
    if (from) {
      get<{ category: string; settings: ShopSettings }>(`/api/admin/shops/${from}/config`)
        .then((c) => { setF((p) => ({ ...p, category: c.category, settings: c.settings })); return get<AdminShop>(`/api/admin/shops/${from}`); })
        .then((s) => setFromName(s.name)).catch((e) => toast.show(errMsg(e), { tone: "error" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates.data]);

  const up = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const applyTemplate = (tid: string, list = templates.data ?? []) => {
    const t = list.find((x) => String(x.id) === tid);
    setF((p) => (t ? { ...p, template_id: tid, category: t.category, settings: t.settings } : { ...p, template_id: "" }));
  };
  const err = (k: string) => fieldErrors[k];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setFormError(""); setFieldErrors({});
    const shopFields = {
      name: f.name.trim(), owner_name: f.owner_name.trim(), category: f.category.trim(), description: blank(f.description),
      logo_url: f.logo_url, banner_url: f.banner_url, phone: f.phone.trim(), whatsapp: blank(f.whatsapp), email: blank(f.email),
      address: f.address.trim(), city: f.city.trim(), district: f.district.trim(), state: f.state.trim(), pin_code: f.pin_code.trim(), maps_url: blank(f.maps_url),
      ...f.settings,
    };
    try {
      if (editing) {
        await patch(`/api/admin/shops/${id}`, shopFields);
        toast.show(`Saved changes to ${f.name}.`);
        nav("/admin/shops");
      } else {
        const shop = await post<AdminShop>("/api/admin/shops", {
          ...shopFields,
          template_id: f.template_id ? Number(f.template_id) : null,
          save_as_template: f.save_template && f.template_name.trim() ? f.template_name.trim() : null,
          seller: { username: f.seller_username.trim(), password: f.seller_password, login_enabled: f.seller_enabled },
        });
        setCreated(shop);
      }
    } catch (ex) {
      if (ex instanceof ApiError && Object.keys(ex.fields).length) {
        setFieldErrors(ex.fields);
        setFormError("Some fields need fixing. They are marked below.");
        document.getElementById("form-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else setFormError(errMsg(ex));
    } finally { setBusy(false); }
  };

  if (created) {
    return (
      <>
        <PageHeader title="Shop created" />
        <div className="card max-w-2xl space-y-4 p-6" role="status">
          <p className="text-lg font-bold">{created.name} is live.</p>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[140px_1fr]">
            <dt className="text-ink-soft">Shop ID</dt><dd className="font-mono">{created.shop_code}</dd>
            <dt className="text-ink-soft">Public page</dt><dd><Link className="font-semibold text-brand underline" to={`/shops/${created.slug}`} target="_blank">/shops/{created.slug}</Link></dd>
            <dt className="text-ink-soft">Seller login</dt><dd><span className="font-mono">{created.seller?.username}</span> (share the password with the owner privately)</dd>
            <dt className="text-ink-soft">Seller dashboard</dt><dd>Created and connected. The seller signs in at <Link className="font-semibold text-brand underline" to="/login">/login</Link>.</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Link to={`/shops/${created.slug}`} target="_blank" className="btn-primary">View public page</Link>
            <button className="btn-secondary" onClick={() => { setCreated(null); setF(EMPTY); }}>Add another shop</button>
            <Link to="/admin/shops" className="btn-secondary">Back to shops</Link>
          </div>
        </div>
      </>
    );
  }

  if (editing && existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;
  if (editing && existing.loading) return <Skeleton className="h-96" />;

  const selectedTpl = templates.data?.find((t) => String(t.id) === f.template_id);

  return (
    <>
      <PageHeader title={editing ? `Edit ${existing.data?.name}` : "Add new shop"}>
        {editing ? `Shop ID ${existing.data?.shop_code}. Changing the name also changes the public web address.` : "Pick a template to fill in the standard settings, then enter the details that are specific to this shop."}
      </PageHeader>

      <form onSubmit={submit} className="max-w-4xl space-y-8" noValidate>
        {!editing && (
          <section className="card space-y-3 p-5" aria-labelledby="tpl-h">
            <h2 id="tpl-h" className="text-lg font-bold">Start from a template</h2>
            {fromName && <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm">Copied appearance and settings from <strong>{fromName}</strong>. Enter the new shop's own details below.</p>}
            {templates.loading ? <Skeleton className="h-10" /> : (
              <SelectField label="Shop template" value={f.template_id} onChange={(e) => applyTemplate(e.target.value)}
                hint={selectedTpl ? selectedTpl.description ?? "Category, appearance and settings are filled in from this template." : "Optional. Templates fill in the category, theme, colours, hours and permissions."}>
                <option value="">No template (use defaults)</option>
                {templates.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </SelectField>
            )}
          </section>
        )}

        <section className="card space-y-4 p-5" aria-labelledby="a-h">
          <h2 id="a-h" className="text-lg font-bold">Shop information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Shop name" required value={f.name} error={err("name")} maxLength={120} onChange={(e) => up("name", e.target.value)} />
            <TextField label="Owner name" required value={f.owner_name} error={err("owner_name")} maxLength={120} onChange={(e) => up("owner_name", e.target.value)} />
            <TextField label="Shop category" required value={f.category} error={err("category")} list="cat-list" hint="For example Grocery, Clothing, Electronics." onChange={(e) => up("category", e.target.value)} />
            <datalist id="cat-list">{[...new Set(templates.data?.map((t) => t.category))].map((c) => <option key={c} value={c} />)}</datalist>
            <div />
            <ImageUpload label="Shop logo" shape="square" value={f.logo_url} onChange={(v) => up("logo_url", v)} />
            <ImageUpload label="Shop banner" value={f.banner_url} onChange={(v) => up("banner_url", v)} />
          </div>
          <TextArea label="Shop description" value={f.description} error={err("description")} maxLength={2000} onChange={(e) => up("description", e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Phone number" required type="tel" value={f.phone} error={err("phone")} placeholder="+91 98400 12345" onChange={(e) => up("phone", e.target.value)} />
            <TextField label="WhatsApp number" type="tel" value={f.whatsapp} error={err("whatsapp")} onChange={(e) => up("whatsapp", e.target.value)} />
            <TextField label="Email address" type="email" value={f.email} error={err("email")} onChange={(e) => up("email", e.target.value)} />
          </div>
        </section>

        <section className="card space-y-4 p-5" aria-labelledby="b-h">
          <h2 id="b-h" className="text-lg font-bold">Shop location</h2>
          <TextField label="Full address" required value={f.address} error={err("address")} maxLength={300} onChange={(e) => up("address", e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextField label="City" required value={f.city} error={err("city")} onChange={(e) => up("city", e.target.value)} />
            <TextField label="District" required value={f.district} error={err("district")} onChange={(e) => up("district", e.target.value)} />
            <TextField label="State" required value={f.state} error={err("state")} onChange={(e) => up("state", e.target.value)} />
            <TextField label="PIN code" required inputMode="numeric" maxLength={6} value={f.pin_code} error={err("pin_code")} onChange={(e) => up("pin_code", e.target.value)} />
          </div>
          <TextField label="Google Maps location link" type="url" value={f.maps_url} error={err("maps_url")} placeholder="https://maps.app.goo.gl/…" hint="Optional. In Google Maps choose Share, then Copy link. If left blank, the map is found from the address." onChange={(e) => up("maps_url", e.target.value)} />
        </section>

        {!editing ? (
          <section className="card space-y-4 p-5" aria-labelledby="c-h">
            <div><h2 id="c-h" className="text-lg font-bold">Seller account</h2><p className="text-sm text-ink-soft">Created together with the shop and connected to it automatically. The seller can only see this shop.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Username" required autoComplete="off" value={f.seller_username} error={err("seller.username")} hint="3–40 characters: letters, numbers, . _ -" onChange={(e) => up("seller_username", e.target.value)} />
              <TextField label="Password" required type="password" autoComplete="new-password" value={f.seller_password} error={err("seller.password")} hint="At least 8 characters with letters and numbers." onChange={(e) => up("seller_password", e.target.value)} />
            </div>
            <Toggle label="Seller can sign in" hint="Turn off to create the account without giving access yet." checked={f.seller_enabled} onChange={(v) => up("seller_enabled", v)} />
          </section>
        ) : (
          <section className="card p-5" aria-labelledby="c-h">
            <h2 id="c-h" className="text-lg font-bold">Seller account</h2>
            <p className="mt-1 text-sm text-ink-soft">{existing.data?.seller ? <>Connected seller: <span className="font-mono">{existing.data.seller.username}</span>. </> : "No seller connected. "}Manage logins and passwords on the <Link className="font-semibold text-brand underline" to="/admin/sellers">Sellers</Link> page.</p>
          </section>
        )}

        <section className="card p-5" aria-labelledby="d-h">
          <h2 id="d-h" className="mb-4 text-lg font-bold">Appearance and settings</h2>
          <SettingsFields value={f.settings} onChange={(v) => up("settings", v)} />
        </section>

        {!editing && (
          <section className="card space-y-3 p-5" aria-labelledby="t-h">
            <h2 id="t-h" className="text-lg font-bold">Reuse these settings</h2>
            <Toggle label="Save appearance and settings as a new template" hint="Next time, pick it from “Start from a template”." checked={f.save_template} onChange={(v) => up("save_template", v)} />
            {f.save_template && <TextField label="Template name" value={f.template_name} placeholder="e.g. Pharmacy" maxLength={80} onChange={(e) => up("template_name", e.target.value)} />}
          </section>
        )}

        <div id="form-error" aria-live="assertive">{formError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{formError}</p>}</div>
        <div className="sticky bottom-0 -mx-4 flex gap-3 border-t border-line bg-chalk/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
          <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create shop"}</button>
          <Link to="/admin/shops" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </>
  );
}
