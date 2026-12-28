import { DAYS } from "../lib/format";
import type { DayHours, ShopSettings, Theme } from "../lib/types";
import { Toggle } from "./ui";

const hours = (closed = false): DayHours => ({ open: "09:00", close: "20:00", closed });
export const DEFAULT_SETTINGS: ShopSettings = {
  theme: "classic",
  primary_color: "#0B3D2E",
  secondary_color: "#E7A400",
  product_display_style: "grid",
  opening_hours: Object.fromEntries(DAYS.map(([k]) => [k, hours(k === "sun")])),
  contact_visibility: { show_phone: true, show_whatsapp: true, show_email: false, show_address: true },
  can_publish_products: true,
  status: "active",
};

const THEMES: { id: Theme; name: string; text: string }[] = [
  { id: "classic", name: "Classic", text: "Colour banner with the shop card overlapping it." },
  { id: "modern", name: "Modern", text: "Clean white header with a colour accent line." },
  { id: "bold", name: "Bold", text: "Full-colour header with large type." },
];

function ColorInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-white p-1" />
        <input aria-label={`${label} hex code`} className="input font-mono" value={value} maxLength={7} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export default function SettingsFields({ value, onChange, showStatus = true }: { value: ShopSettings; onChange: (v: ShopSettings) => void; showStatus?: boolean }) {
  const set = <K extends keyof ShopSettings>(k: K, v: ShopSettings[K]) => onChange({ ...value, [k]: v });
  const setDay = (day: string, patch: Partial<DayHours>) =>
    set("opening_hours", { ...value.opening_hours, [day]: { ...(value.opening_hours[day] ?? hours()), ...patch } });
  const copyMonday = () => {
    const mon = value.opening_hours.mon ?? hours();
    set("opening_hours", Object.fromEntries(DAYS.map(([k]) => [k, { ...mon }])));
  };
  const cv = value.contact_visibility;
  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="mb-3 font-display text-base font-bold">Shop appearance</legend>
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={value.theme === t.id} onClick={() => set("theme", t.id)}
              className={`rounded-card border p-3 text-left ${value.theme === t.id ? "border-brand bg-brand-soft ring-2 ring-brand/30" : "border-line hover:bg-chalk"}`}>
              <ThemePreview theme={t.id} primary={value.primary_color} secondary={value.secondary_color} />
              <span className="mt-2 block text-sm font-semibold">{t.name}</span>
              <span className="block text-xs text-ink-soft">{t.text}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ColorInput id="c1" label="Primary colour" value={value.primary_color} onChange={(v) => set("primary_color", v)} />
          <ColorInput id="c2" label="Secondary colour" value={value.secondary_color} onChange={(v) => set("secondary_color", v)} />
          <div>
            <label htmlFor="pds" className="label">Product display style</label>
            <select id="pds" className="input" value={value.product_display_style} onChange={(e) => set("product_display_style", e.target.value as "grid" | "list")}>
              <option value="grid">Grid of cards</option><option value="list">Compact list</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-base font-bold">Opening hours</legend>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Day</th><th>Opens</th><th>Closes</th><th>Closed all day</th></tr></thead>
            <tbody>
              {DAYS.map(([k, label]) => {
                const h = value.opening_hours[k] ?? hours();
                return (
                  <tr key={k}>
                    <td className="font-medium">{label}</td>
                    <td><input aria-label={`${label} opening time`} type="time" className="input !w-32" value={h.open} disabled={h.closed} onChange={(e) => setDay(k, { open: e.target.value })} /></td>
                    <td><input aria-label={`${label} closing time`} type="time" className="input !w-32" value={h.close} disabled={h.closed} onChange={(e) => setDay(k, { close: e.target.value })} /></td>
                    <td><input aria-label={`${label} closed`} type="checkbox" className="h-4 w-4 accent-[#0B3D2E]" checked={h.closed} onChange={(e) => setDay(k, { closed: e.target.checked })} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn-secondary btn-sm mt-2" onClick={copyMonday}>Copy Monday’s hours to every day</button>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-base font-bold">Contact visibility on the public page</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Show phone number" checked={cv.show_phone} onChange={(v) => set("contact_visibility", { ...cv, show_phone: v })} />
          <Toggle label="Show WhatsApp number" checked={cv.show_whatsapp} onChange={(v) => set("contact_visibility", { ...cv, show_whatsapp: v })} />
          <Toggle label="Show email address" checked={cv.show_email} onChange={(v) => set("contact_visibility", { ...cv, show_email: v })} />
          <Toggle label="Show full street address" hint="City and district always show." checked={cv.show_address} onChange={(v) => set("contact_visibility", { ...cv, show_address: v })} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-base font-bold">Permissions and status</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Seller can publish products" hint="When off, the seller can only save drafts." checked={value.can_publish_products} onChange={(v) => set("can_publish_products", v)} />
          {showStatus && <Toggle label="Shop is active" hint="Inactive shops are hidden from the public and sellers cannot sign in." checked={value.status === "active"} onChange={(v) => set("status", v ? "active" : "inactive")} />}
        </div>
      </fieldset>
    </div>
  );
}

function ThemePreview({ theme, primary, secondary }: { theme: Theme; primary: string; secondary: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-line bg-white" aria-hidden>
      {theme === "classic" && (<><div className="h-8" style={{ background: primary }} /><div className="mx-2 -mt-3 h-6 rounded bg-white shadow" /><div className="h-3" /></>)}
      {theme === "modern" && (<><div className="h-3 bg-white" /><div className="mx-2 h-2 w-12 rounded bg-ink/70" /><div className="mx-2 mt-1.5 h-1 w-8 rounded" style={{ background: secondary }} /><div className="h-4" /></>)}
      {theme === "bold" && (<><div className="h-14" style={{ background: primary }}><div className="mx-2 pt-3"><div className="h-2 w-14 rounded bg-white/90" /><div className="mt-1 h-1 w-8 rounded" style={{ background: secondary }} /></div></div></>)}
    </div>
  );
}
