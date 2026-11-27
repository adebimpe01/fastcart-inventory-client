import type { Tone } from "@/components/ui/Badge";

export interface Product {
  id: string; name: string; sku: string | null; barcode: string | null;
  price: number; costPrice: number | null; reorderLevel: number; expiryDate: string | null;
  category: { id: string; name: string } | null;
  quantity: number; status: "in" | "low" | "out";
  daysToExpiry: number | null; expiry: "none" | "ok" | "warning" | "critical" | "expired";
}
export interface Category { id: string; name: string; productCount: number }
export interface Paged<T> { total: number; page: number; pageSize: number; items: T[] }
export interface Stats { total: number; inStock: number; low: number; out: number; expiring: number }

export const STATUS_META: Record<Product["status"], { label: string; tone: Tone }> = {
  in: { label: "In Stock", tone: "green" },
  low: { label: "Low Stock", tone: "amber" },
  out: { label: "Out of Stock", tone: "red" },
};

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

// Colour-coded expiry: red = expired / within 7 days, amber = within 30 days, green = fine.
export function expiryMeta(p: Product): { label: string; tone: Tone } | null {
  const d = p.daysToExpiry;
  switch (p.expiry) {
    case "none": return null;
    case "expired": return { label: `Expired ${Math.abs(d ?? 0)}d ago`, tone: "red" };
    case "critical": return { label: d === 0 ? "Expires today" : `Expires in ${d}d`, tone: "red" };
    case "warning": return { label: `Expires in ${d}d`, tone: "amber" };
    default: return { label: fmtDate(p.expiryDate!), tone: "green" };
  }
}

export const can = (user: { role: string; permissions: string[] } | null, perm: string) =>
  !!user && (user.role === "OWNER" || user.permissions.includes(perm));
