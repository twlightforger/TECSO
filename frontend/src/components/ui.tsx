import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes,
} from "react";
import { ApiError, uploadImage } from "../lib/api";
import { initials, onColor } from "../lib/format";

/* ---------------------------------------------------------------- data loading */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fn()
      .then((d) => !cancelled && (setData(d), setError(null)))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Something went wrong."))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload, setData };
}

export const errMsg = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : "Something went wrong.");

/* ---------------------------------------------------------------- toasts with undo */
type Toast = { id: number; text: string; tone: "ok" | "error"; undo?: () => void };
const ToastCtx = createContext<{ show: (text: string, o?: { undo?: () => void; tone?: "ok" | "error" }) => void }>({ show: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const show = useCallback((text: string, o: { undo?: () => void; tone?: "ok" | "error" } = {}) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone: o.tone ?? "ok", undo: o.undo }]);
    // undo stays for 12s; plain messages for 5s (errors stay longer)
    setTimeout(() => dismiss(id), o.undo ? 12000 : o.tone === "error" ? 8000 : 5000);
  }, []);
  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-lg px-4 py-3 text-sm shadow-lg ${t.tone === "error" ? "bg-red-700 text-white" : "bg-ink text-white"}`}>
            <span>{t.text}</span>
            {t.undo && (
              <button className="font-semibold underline underline-offset-2" onClick={() => { t.undo!(); dismiss(t.id); }}>
                Undo
              </button>
            )}
            <button aria-label="Dismiss message" className="-mr-1 px-1 opacity-70 hover:opacity-100" onClick={() => dismiss(t.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------------------------------------------------------- confirm dialog (safe option focused first) */
export function ConfirmDialog(props: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  typeToConfirm?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState("");
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && props.onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ready = !props.typeToConfirm || typed.trim().toLowerCase() === props.typeToConfirm.toLowerCase();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && props.onCancel()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" className="w-full max-w-md rounded-card bg-white p-6 shadow-xl">
        <h2 id="dlg-title" className="text-lg font-bold">{props.title}</h2>
        <div className="mt-2 text-sm text-ink-soft">{props.children}</div>
        {props.typeToConfirm && (
          <div className="mt-4">
            <label className="label" htmlFor="confirm-type">Type <span className="font-mono">{props.typeToConfirm}</span> to confirm</label>
            <input id="confirm-type" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} className="btn-secondary" onClick={props.onCancel}>Cancel</button>
          <button className="btn bg-red-700 text-white hover:bg-red-800" disabled={!ready || props.busy} onClick={props.onConfirm}>
            {props.busy ? "Working…" : props.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- states */
export const Skeleton = ({ className = "" }: { className?: string }) => <div className={`skeleton rounded-lg ${className}`} aria-hidden />;

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-card border border-red-200 bg-red-50 p-6 text-center">
      <p className="font-semibold text-red-800">Couldn't load this</p>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      {onRetry && <button className="btn-secondary mt-4" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-chalk/60 px-6 py-12 text-center">
      <p className="font-display text-lg font-bold">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- small pieces */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
          <path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L1.4 7.8l6-.8z" fill={i <= Math.round(value) ? "#E7A400" : "#DDE4E0"} />
        </svg>
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange(i)}
          className="rounded p-0.5"
        >
          <svg width="30" height="30" viewBox="0 0 20 20" aria-hidden>
            <path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L1.4 7.8l6-.8z" fill={i <= (hover || value) ? "#E7A400" : "#DDE4E0"} />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "green" | "red" | "amber" | "gray" | "blue" }) {
  const t = { green: "bg-emerald-50 text-emerald-800", red: "bg-red-50 text-red-700", amber: "bg-amber-50 text-amber-800", gray: "bg-chalk text-ink-soft", blue: "bg-sky-50 text-sky-800" }[tone];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}

export function ShopMark({ name, logo, color, size = 44 }: { name: string; logo?: string | null; color: string; size?: number }) {
  if (logo) return <img src={logo} alt="" width={size} height={size} className="rounded-lg object-cover" style={{ width: size, height: size }} />;
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-lg font-display font-bold" style={{ width: size, height: size, background: color, color: onColor(color), fontSize: size * 0.4 }} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function ProductImage({ src, name, color = "#0B3D2E", className = "" }: { src?: string | null; name: string; color?: string; className?: string }) {
  if (src) return <img src={src} alt={name} loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div className={`flex items-center justify-center font-display text-3xl font-bold ${className}`} style={{ background: color + "18", color }} role="img" aria-label={`${name} (no photo yet)`}>
      {initials(name)}
    </div>
  );
}

export function Pager({ total, limit, offset, onChange }: { total: number; limit: number; offset: number; onChange: (o: number) => void }) {
  if (total <= limit) return null;
  const page = Math.floor(offset / limit) + 1;
  const pages = Math.ceil(total / limit);
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-3 text-sm">
      <button className="btn-secondary btn-sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>Previous</button>
      <span className="text-ink-soft">Page {page} of {pages}</span>
      <button className="btn-secondary btn-sm" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}>Next</button>
    </nav>
  );
}

/* ---------------------------------------------------------------- form fields */
type FieldProps = { label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; htmlFor: string };
export function Field({ label, hint, error, required, children, htmlFor }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}{required && <span className="text-red-600" aria-hidden> *</span>}</label>
      {children}
      {error ? <p id={`${htmlFor}-err`} className="mt-1 text-xs font-medium text-red-700">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function TextField({ label, hint, error, required, ...rest }: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = rest.id ?? `f-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={id}>
      <input id={id} className={`input ${error ? "border-red-400" : ""}`} required={required} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...rest} />
    </Field>
  );
}

export function TextArea({ label, hint, error, ...rest }: { label: string; hint?: string; error?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = rest.id ?? `f-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <textarea id={id} rows={3} className={`input ${error ? "border-red-400" : ""}`} {...rest} />
    </Field>
  );
}

export function SelectField({ label, hint, error, children, ...rest }: { label: string; hint?: string; error?: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = rest.id ?? `f-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <select id={id} className="input" {...rest}>{children}</select>
    </Field>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
      <span className="text-sm"><span className="font-semibold">{label}</span>{hint && <span className="block text-xs text-ink-faint">{hint}</span>}</span>
    </label>
  );
}

export function ImageUpload({ label, value, onChange, shape = "wide" }: { label: string; value: string | null | undefined; onChange: (url: string | null) => void; shape?: "wide" | "square" }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr("");
    try { onChange(await uploadImage(file)); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-chalk ${shape === "wide" ? "h-20 w-36" : "h-20 w-20"}`}>
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="px-2 text-center text-xs text-ink-faint">No image</span>}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" id={`up-${label}`} onChange={(e) => pick(e.target.files?.[0])} />
          <label htmlFor={`up-${label}`} className={`btn-secondary btn-sm cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>{busy ? "Uploading…" : value ? "Replace image" : "Upload image"}</label>
          {value && <button type="button" className="text-xs font-semibold text-red-700 hover:underline" onClick={() => onChange(null)}>Remove</button>}
          <p className="text-xs text-ink-faint">PNG, JPG, WebP or GIF, up to 3 MB.</p>
        </div>
      </div>
      {err && <p className="mt-1 text-xs font-medium text-red-700" role="alert">{err}</p>}
    </div>
  );
}

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-brand"} ${className}`}>
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="7" fill={light ? "#FFFFFF" : "#0B3D2E"} />
        <path d="M8 10h16M16 10v13" stroke={light ? "#0B3D2E" : "#fff"} strokeWidth="3.2" strokeLinecap="round" />
      </svg>
      TECSO
    </span>
  );
}
