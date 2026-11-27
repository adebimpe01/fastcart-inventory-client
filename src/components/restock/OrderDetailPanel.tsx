"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { naira } from "@/lib/format";
import { can, fmtDate } from "@/lib/inventory";
import { OrderDetail, PO_STATUS } from "@/lib/restock";

export function OrderDetailPanel({ id, onClose, onChanged, notify }: {
  id: string; onClose: () => void; onChanged: () => void; notify: (m: string) => void;
}) {
  const { user } = useAuth();
  const ask = useConfirm();
  const [o, setO] = useState<OrderDetail | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => api<OrderDetail>(`/purchase-orders/${id}`).then(setO).catch((e) => notify(e.message));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  async function setStatus(status: "DELIVERED" | "CANCELLED") {
    const ok = await ask(status === "DELIVERED"
      ? { title: "Mark order as received?", message: "The ordered quantities will be added to your inventory stock.", confirmLabel: "Mark as received", tone: "primary" }
      : { title: "Cancel this order?", message: "The order will be marked as cancelled. This can’t be undone.", confirmLabel: "Cancel order", tone: "danger", cancelLabel: "Keep order" });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await api<{ message: string }>(`/purchase-orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(r.message); await load(); onChanged();
    } catch (e: any) { notify(e.message); } finally { setBusy(false); }
  }

  const st = o && PO_STATUS[o.status];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full flex-col bg-white shadow-xl sm:max-w-lg">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{o?.number ?? "Loading…"}</h2>
            {st && <div className="mt-2"><Badge tone={st.tone}>{st.label}</Badge></div>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {o && (
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            <dl className="divide-y divide-slate-100 text-sm">
              {([
                ["Supplier", o.supplier.name],
                ["Contact", [o.supplier.phone, o.supplier.email].filter(Boolean).join(" · ") || "—"],
                ["Deliver to", o.store],
                ["Created", fmtDate(o.createdAt)],
                ["Expected", o.expectedAt ? fmtDate(o.expectedAt) : "—"],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900">{v}</dd></div>
              ))}
            </dl>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Items</p>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {o.items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0"><p className="truncate font-medium text-slate-900">{i.name}</p><p className="text-xs text-slate-500">{i.quantity} × {naira(i.unitCost)}</p></div>
                    <span className="font-medium">{naira(i.quantity * i.unitCost)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between text-base font-semibold"><span>Total</span><span>{naira(o.total)}</span></div>
            </div>

            {o.notes && <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><p className="mb-1 font-medium text-slate-700">Notes</p>{o.notes}</div>}
          </div>
        )}

        {o?.status === "PENDING" && can(user, "inventory.receive") && (
          <div className="flex gap-2 border-t border-slate-100 p-5">
            <Button className="flex-1" disabled={busy} onClick={() => setStatus("DELIVERED")}><CheckCircle2 className="h-4 w-4" /> Mark as Received</Button>
            <Button variant="secondary" disabled={busy} onClick={() => setStatus("CANCELLED")}><XCircle className="h-4 w-4" /> Cancel</Button>
          </div>
        )}
      </aside>
    </div>
  );
}
