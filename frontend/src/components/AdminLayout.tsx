import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Logo } from "./ui";

const NAV: { to: string; label: string; end?: boolean }[] = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/shops", label: "Shops" },
  { to: "/admin/shops/new", label: "Add new shop" },
  { to: "/admin/templates", label: "Shop templates" },
  { to: "/admin/sellers", label: "Sellers" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/feedback", label: "Customer feedback" },
];

/** Admin = dark sidebar, dense tables. Sellers get a completely different (light, top-bar) workspace. */
export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (loading) return <div className="p-8 text-ink-soft">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/seller" replace />;
  const link = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? "bg-white text-brand" : "text-white/80 hover:bg-white/10 hover:text-white"}`;
  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col gap-1 p-4">
      <Link to="/admin" className="mb-1 px-1" aria-label="Admin home"><Logo light /></Link>
      <p className="mb-4 px-1 text-xs text-white/60">Admin console</p>
      {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end ?? n.to === "/admin/shops/new"} className={link} onClick={() => setOpen(false)}>{n.label}</NavLink>)}
      <div className="mt-auto space-y-1 border-t border-white/15 pt-4">
        <Link to="/" className="block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10" target="_blank">View public site</Link>
        <button className="block w-full rounded-lg px-3 py-2 text-left text-sm text-white/80 hover:bg-white/10" onClick={() => { logout(); nav("/login"); }}>
          Sign out ({user.username})
        </button>
      </div>
    </nav>
  );
  return (
    <div className="min-h-screen bg-chalk lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen bg-brand lg:block">{sidebar}</aside>
      <div className="flex items-center justify-between bg-brand px-4 py-3 text-white lg:hidden">
        <Logo light />
        <button className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
      {open && <div className="bg-brand lg:hidden">{sidebar}</div>}
      <main className="min-w-0 p-4 sm:p-8"><Outlet /></main>
    </div>
  );
}

export function PageHeader({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-extrabold text-ink">{title}</h1>{children && <p className="mt-1 text-sm text-ink-soft">{children}</p>}</div>
      {action}
    </div>
  );
}
