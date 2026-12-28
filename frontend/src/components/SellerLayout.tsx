import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { onColor } from "../lib/format";
import { Logo } from "./ui";

/** Seller workspace: light top bar tinted with the shop's own colour. Deliberately unlike the admin console. */
export default function SellerLayout() {
  const { user, loading, logout } = useAuth();
  const nav = useNavigate();
  if (loading) return <div className="p-8 text-ink-soft">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "seller" || !user.shop) return <Navigate to="/admin" replace />;
  const color = user.shop.primary_color;
  const link = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 px-1 py-3 text-sm font-semibold ${isActive ? "border-brand text-brand" : "border-transparent text-ink-soft hover:text-ink"}`;
  return (
    <div className="min-h-screen bg-white">
      <div className="h-1.5" style={{ background: color }} />
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 pt-3">
          <Link to="/seller" aria-label="Seller home"><Logo /></Link>
          <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: color, color: onColor(color) }}>{user.shop.name}</span>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link to={`/shops/${user.shop.slug}`} target="_blank" className="font-semibold text-brand hover:underline">View my public page</Link>
            <button className="btn-secondary btn-sm" onClick={() => { logout(); nav("/login"); }}>Sign out</button>
          </div>
          <nav aria-label="Seller" className="flex w-full gap-5">
            <NavLink to="/seller" end className={link}>Today</NavLink>
            <NavLink to="/seller/products" className={link}>My products</NavLink>
            <NavLink to="/seller/reviews" className={link}>Reviews</NavLink>
            <NavLink to="/seller/shop" className={link}>Shop details</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8"><Outlet /></main>
    </div>
  );
}
