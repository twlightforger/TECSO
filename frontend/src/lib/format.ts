import type { OpeningHours, StockStatus } from "./types";

export const DAYS = [
  ["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"],
  ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"],
] as const;

export const rupees = (n: number) =>
  "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

export const unitLabel = (unit: string) => (unit === "piece" ? "" : `/${unit}`);

export const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export const timeLabel = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).format(d).toLowerCase();
};

export const digits = (phone: string) => phone.replace(/[^\d]/g, "");
export const telLink = (phone: string) => `tel:+${digits(phone).replace(/^0+/, "")}`;
export const whatsappLink = (phone: string, text?: string) => {
  let d = digits(phone);
  if (d.length === 10) d = "91" + d; // assume India when no country code
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

export const STOCK: Record<StockStatus, { label: string; cls: string }> = {
  in_stock: { label: "In stock", cls: "bg-emerald-50 text-emerald-800" },
  low_stock: { label: "Low stock", cls: "bg-amber-50 text-amber-800" },
  out_of_stock: { label: "Out of stock", cls: "bg-red-50 text-red-700" },
};

/** Is the shop open right now? Uses India time because TECSO shops are local. */
export function openNow(hours: OpeningHours): { open: boolean; text: string } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = get("weekday").slice(0, 3).toLowerCase();
  const now = `${get("hour")}:${get("minute")}`;
  const h = hours?.[day];
  if (!h || h.closed) return { open: false, text: "Closed today" };
  if (now >= h.open && now < h.close) return { open: true, text: `Open until ${timeLabel(h.close)}` };
  if (now < h.open) return { open: false, text: `Opens at ${timeLabel(h.open)}` };
  return { open: false, text: "Closed for today" };
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** Readable text colour (black/white) for a given background hex. */
export const onColor = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#14201B" : "#FFFFFF";
};
