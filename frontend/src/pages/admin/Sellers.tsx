import { useState, type FormEvent } from "react";
import { PageHeader } from "../../components/AdminLayout";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Skeleton, TextField, errMsg, useAsync, useToast } from "../../components/ui";
import { ApiError, del, get, patch, post } from "../../lib/api";
import { dateLabel } from "../../lib/format";
import type { AdminShop, Seller } from "../../lib/types";

export default function Sellers() {
  const sellers = useAsync(() => get<Seller[]>("/api/admin/sellers"), []);
  const shops = useAsync(() => get<AdminShop[]>("/api/admin/shops"), []);
  const toast = useToast();
  const [resetFor, setResetFor] = useState<Seller | null>(null);
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [toDelete, setToDelete] = useState<Seller | null>(null);
  const [busy, setBusy] = useState(false);
  const [add, setAdd] = useState({ shop_id: "", username: "", password: "" });
  const [addErr, setAddErr] = useState<Record<string, string>>({});
  const [addMsg, setAddMsg] = useState("");

  const reloadAll = () => { sellers.reload(); shops.reload(); };
  const shopsWithoutSeller = shops.data?.filter((s) => !s.seller) ?? [];

  const toggle = async (s: Seller) => {
    try {
      await patch(`/api/admin/sellers/${s.id}`, { login_enabled: !s.login_enabled });
      toast.show(s.login_enabled ? `${s.username} can no longer sign in.` : `${s.username} can sign in again.`, {
        undo: async () => { await patch(`/api/admin/sellers/${s.id}`, { login_enabled: s.login_enabled }); reloadAll(); },
      });
      reloadAll();
    } catch (e) { toast.show(errMsg(e), { tone: "error" }); }
  };
  const resetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetFor) return;
    setBusy(true); setPwErr("");
    try { await patch(`/api/admin/sellers/${resetFor.id}`, { password: pw }); toast.show(`New password set for ${resetFor.username}. Share it privately.`); setResetFor(null); setPw(""); }
    catch (ex) { setPwErr(ex instanceof ApiError ? (ex.fields.password ?? ex.message) : errMsg(ex)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try { await del(`/api/admin/sellers/${toDelete.id}`); toast.show(`Removed login ${toDelete.username}. The shop stays online.`); setToDelete(null); reloadAll(); }
    catch (e) { toast.show(errMsg(e), { tone: "error" }); } finally { setBusy(false); }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setAddErr({}); setAddMsg("");
    try {
      await post("/api/admin/sellers", { shop_id: Number(add.shop_id), username: add.username.trim(), password: add.password, login_enabled: true });
      toast.show(`Created login ${add.username.trim()}.`); setAdd({ shop_id: "", username: "", password: "" }); reloadAll();
    } catch (ex) {
      if (ex instanceof ApiError && Object.keys(ex.fields).length) setAddErr(ex.fields);
      setAddMsg(errMsg(ex));
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Sellers">Each seller signs in to one shop and sees only that shop. New sellers are created with their shop; use this page to reset passwords, pause access or reconnect a shop.</PageHeader>
      {sellers.error ? <ErrorState message={sellers.error} onRetry={sellers.reload} /> : sellers.loading ? <Skeleton className="h-48" /> : sellers.data!.length === 0 ? (
        <EmptyState title="No seller accounts yet">Seller accounts are created when you add a shop.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Username</th><th>Shop</th><th>Login</th><th>Last sign-in</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {sellers.data!.map((s) => (
                <tr key={s.id}>
                  <td className="font-mono text-xs font-semibold">{s.username}</td>
                  <td>{s.shop ? <><span className="font-medium">{s.shop.name}</span> <span className="font-mono text-xs text-ink-faint">{s.shop.shop_code}</span> {s.shop.status === "inactive" && <Badge tone="gray">shop inactive</Badge>}</> : "–"}</td>
                  <td><Badge tone={s.login_enabled ? "green" : "red"}>{s.login_enabled ? "Can sign in" : "Disabled"}</Badge></td>
                  <td className="text-ink-soft">{s.last_login ? dateLabel(s.last_login) : "Never"}</td>
                  <td><div className="flex flex-wrap justify-end gap-1.5">
                    <button className="btn-secondary btn-sm" onClick={() => { setResetFor(s); setPw(""); setPwErr(""); }} aria-label={`Reset password for ${s.username}`}>Reset password</button>
                    <button className="btn-secondary btn-sm" onClick={() => toggle(s)} aria-label={`${s.login_enabled ? "Disable" : "Enable"} login for ${s.username}`}>{s.login_enabled ? "Disable login" : "Enable login"}</button>
                    <button className="btn-danger btn-sm" onClick={() => setToDelete(s)} aria-label={`Remove login ${s.username}`}>Remove</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {shopsWithoutSeller.length > 0 && (
        <form onSubmit={create} className="card mt-8 max-w-2xl space-y-4 p-5" noValidate>
          <div><h2 className="text-lg font-bold">Connect a seller to a shop</h2><p className="text-sm text-ink-soft">These shops have no seller login: {shopsWithoutSeller.map((s) => s.name).join(", ")}.</p></div>
          <div>
            <label htmlFor="ns-shop" className="label">Shop</label>
            <select id="ns-shop" className="input" required value={add.shop_id} onChange={(e) => setAdd({ ...add, shop_id: e.target.value })}>
              <option value="">Choose a shop</option>{shopsWithoutSeller.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.shop_code})</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Username" autoComplete="off" value={add.username} error={addErr["username"]} onChange={(e) => setAdd({ ...add, username: e.target.value })} />
            <TextField label="Password" type="password" autoComplete="new-password" value={add.password} error={addErr["password"]} hint="At least 8 characters with letters and numbers." onChange={(e) => setAdd({ ...add, password: e.target.value })} />
          </div>
          {addMsg && <p role="alert" className="text-sm font-medium text-red-700">{addMsg}</p>}
          <button className="btn-primary" disabled={busy || !add.shop_id}>Create seller login</button>
        </form>
      )}

      {resetFor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && setResetFor(null)}>
          <form onSubmit={resetPassword} role="dialog" aria-modal="true" aria-labelledby="rp-h" className="w-full max-w-md space-y-4 rounded-card bg-white p-6 shadow-xl">
            <h2 id="rp-h" className="text-lg font-bold">Reset password for {resetFor.username}</h2>
            <TextField label="New password" type="password" autoComplete="new-password" autoFocus value={pw} error={pwErr} hint="At least 8 characters with letters and numbers." onChange={(e) => setPw(e.target.value)} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setResetFor(null)}>Cancel</button>
              <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Set new password"}</button>
            </div>
          </form>
        </div>
      )}
      {toDelete && (
        <ConfirmDialog title={`Remove login ${toDelete.username}?`} confirmLabel="Remove login" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          {toDelete.shop?.name ?? "The shop"} stays online, but nobody can sign in to manage it until you connect a new seller. To pause access temporarily, use <strong>Disable login</strong> instead.
        </ConfirmDialog>
      )}
    </>
  );
}
