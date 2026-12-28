import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Logo, TextField, errMsg } from "../components/ui";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/seller"} replace />;
  const signIn = async (name: string, pass: string) => {
    setBusy(true); setError("");
    try {
      const u = await login(name.trim(), pass);
      nav(u.role === "admin" ? "/admin" : "/seller", { replace: true });
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void signIn(username, password); };
  return (
    <div className="flex min-h-screen items-center justify-center bg-chalk px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-6 flex justify-center" aria-label="TECSO home"><Logo className="!text-2xl" /></Link>
        <form onSubmit={submit} className="card space-y-4 p-6 shadow-sm">
          <div>
            <h1 className="text-xl font-bold">Sign in</h1>
            <p className="mt-1 text-sm text-ink-soft">For TECSO admin and shop sellers. Shops and accounts are created by TECSO admin.</p>
          </div>
          <TextField label="Username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
          <TextField label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        {import.meta.env.VITE_DEMO && (
          <div className="card mt-4 space-y-2 p-4 text-sm">
            <p className="font-semibold">Try the demo</p>
            <p className="text-ink-soft">One click signs in with a ready-made account.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => signIn("admin", "Admin@12345")}>Sign in as admin</button>
              <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => signIn("freshmart_seller", "Seller@123")}>Sign in as Fresh Mart seller</button>
              <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => signIn("techworld_seller", "Seller@123")}>Sign in as Tech World seller</button>
            </div>
          </div>
        )}
        <p className="mt-4 text-center text-sm text-ink-soft"><Link to="/" className="font-semibold text-brand hover:underline">Back to marketplace</Link></p>
      </div>
    </div>
  );
}
