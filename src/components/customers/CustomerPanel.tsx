"use client";
import { useEffect, useState } from "react";
import { Mail, Pencil, Phone, ShoppingBag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { naira } from "@/lib/format";
import { can, fmtDate } from "@/lib/inventory";
import { CustomerDetail } from "@/lib/customers";
import { initials } from "@/lib/team";

export function CustomerPanel({ id, onClose, onEdit, onChanged, notify, version }: {
  id: string; onClose: () => void; onEdit: (c: CustomerDetail) => void; onChanged: () => void; notify: (m: string) => void; version: number;
}) {
  const { user } = useAuth();
  const ask = useConfirm();
  const [c, setC] = useState<CustomerDetail | null>(null);

  useEffect(() => { api<CustomerDetail>(`/customers/${id}`).then(setC).catch((e) => notify(e.message)); }, [id, version, notify]);

  async function remove() {
    if (!c || !(await ask({ title: "Delete this customer?", message: `${c.fullName} will be removed. Their past sales are kept.`, confirmLabel: "Delete customer", tone: "danger" }))) return;
    try { await api(`/customers/${id}`, { method: "DELETE" }); notify("Customer deleted"); onChanged(); onClose(); } catch (e: any) { notify(e.message); }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full flex-col bg-white shadow-xl sm:max-w-md">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-semibold text-white">{c ? initials(c.fullName) : "…"}</span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">{c?.fullName ?? "Loading…"}</h2>
              {c && <p className="text-sm text-slate-500">Customer since {fmtDate(c.createdAt)}</p>}
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {c && (
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Total spent</p><p className="mt-1 text-xl font-semibold text-slate-900">{naira(c.totalSpent)}</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Orders</p><p className="mt-1 text-xl font-semibold text-slate-900">{c.orderCount}</p></div>
            </div>
            <div className="space-y-2 text-sm text-slate-700">
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" />{c.phone ?? "No phone"}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" />{c.email ?? "No email"}</p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Purchase history</p>
              {c.sales.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500"><ShoppingBag className="mx-auto mb-2 h-6 w-6 text-slate-300" />No purchases yet. Sales made to this customer will appear here.</div>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {c.sales.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <div className="min-w-0"><p className="font-medium text-slate-900">{fmtDate(s.createdAt)}</p><p className="truncate text-xs text-slate-500">{s.itemCount} item{s.itemCount !== 1 ? "s" : ""} · {s.store} · {s.cashier}</p></div>
                      <span className="font-semibold">{naira(s.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {c && (
          <div className="flex gap-2 border-t border-slate-100 p-5">
            {can(user, "customers.register") && <Button variant="secondary" onClick={() => onEdit(c)}><Pencil className="h-4 w-4" /> Edit</Button>}
            {can(user, "customers.delete") && <Button variant="ghost" className="ml-auto text-red-600 hover:bg-red-50" onClick={remove}><Trash2 className="h-4 w-4" /> Delete</Button>}
          </div>
        )}
      </aside>
    </div>
  );
}
