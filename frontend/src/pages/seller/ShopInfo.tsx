import { Link } from "react-router-dom";
import { Badge, ErrorState, ShopMark, Skeleton, useAsync } from "../../components/ui";
import { get } from "../../lib/api";
import { DAYS, timeLabel } from "../../lib/format";
import type { AdminShop } from "../../lib/types";

type Info = Omit<AdminShop, "seller" | "template_id">;

export default function ShopInfo() {
  const { data: s, loading, error, reload } = useAsync(() => get<Info>("/api/seller/shop"), []);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !s) return <Skeleton className="h-64" />;
  const rows: [string, string][] = [
    ["Shop ID", s.shop_code], ["Owner", s.owner_name], ["Category", s.category], ["Phone", s.phone], ["WhatsApp", s.whatsapp ?? "Not set"], ["Email", s.email ?? "Not set"],
    ["Address", `${s.address}, ${s.city}, ${s.district}, ${s.state} ${s.pin_code}`],
  ];
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4"><ShopMark name={s.name} logo={s.logo_url} color={s.primary_color} size={64} />
        <div><h1 className="text-2xl font-extrabold">{s.name}</h1><p className="text-sm text-ink-soft"><Badge tone={s.can_publish_products ? "green" : "amber"}>{s.can_publish_products ? "You can publish products" : "Publishing is off"}</Badge></p></div></div>
      <p className="rounded-card bg-brand-soft px-4 py-3 text-sm">Shop details are managed by TECSO admin so every listing stays accurate. To change anything here, ask the TECSO team.</p>
      <dl className="card divide-y divide-line">
        {rows.map(([k, v]) => <div key={k} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[140px_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        <div className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[140px_1fr]"><dt className="text-ink-soft">Opening hours</dt>
          <dd><ul className="space-y-0.5">{DAYS.map(([k, label]) => { const h = s.opening_hours[k]; return <li key={k} className="flex justify-between gap-4 sm:max-w-xs"><span>{label}</span><span className="tabular-nums">{!h || h.closed ? "Closed" : `${timeLabel(h.open)} – ${timeLabel(h.close)}`}</span></li>; })}</ul></dd></div>
      </dl>
      <Link to={`/shops/${s.slug}`} target="_blank" className="btn-secondary">View my public page</Link>
    </div>
  );
}
