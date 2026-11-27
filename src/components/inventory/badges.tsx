import { Badge } from "@/components/ui/Badge";
import { Product, STATUS_META, expiryMeta } from "@/lib/inventory";

export function StockBadge({ p }: { p: Product }) {
  const m = STATUS_META[p.status];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function ExpiryBadge({ p }: { p: Product }) {
  const m = expiryMeta(p);
  return m ? <Badge tone={m.tone}>{m.label}</Badge> : <span className="text-slate-400">—</span>;
}
