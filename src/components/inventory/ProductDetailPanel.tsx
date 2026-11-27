"use client";
import { useState } from "react";
import { Minus, Pencil, Plus, Trash2, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { naira } from "@/lib/format";
import { Product, can, fmtDate } from "@/lib/inventory";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ExpiryBadge, StockBadge } from "./badges";

export function ProductDetailPanel({ product, onClose, onEdit, onOrder, onChanged, notify }: {
  product: Product; onClose: () => void; onEdit: () => void; onOrder: () => void;
  onChanged: (p: Product | null) => void; notify: (m: string) => void;
}) {
  const { user } = useAuth();
  const ask = useConfirm();
  const [delta, setDelta] = useState("");
  const [busy, setBusy] = useState(false);

  async function adjust(sign: 1 | -1) {
    const n = Number(delta);
    if (!Number.isInteger(n) || n <= 0) return notify("Enter a whole number greater than 0");
    setBusy(true);
    try {
      const p = await api<Product>(`/products/${product.id}/stock`, { method: "POST", body: JSON.stringify({ delta: sign * n }) });
      setDelta(""); onChanged(p); notify("Stock updated");
    } catch (e: any) { notify(e.message); } finally { setBusy(false); }
  }

  async function remove() {
    if (!(await ask({ title: "Delete this product?", message: `“${product.name}” will be removed from your inventory. Past sales and orders are kept.`, confirmLabel: "Delete product", tone: "danger" }))) return;
    try { await api(`/products/${product.id}`, { method: "DELETE" }); onChanged(null); notify("Product deleted"); onClose(); }
    catch (e: any) { notify(e.message); }
  }

  const rows: [string, React.ReactNode][] = [
    ["Category", product.category?.name ?? "—"],
    ["Selling price", naira(product.price)],
    ["Cost price", product.costPrice != null ? naira(product.costPrice) : "—"],
    ["Barcode", product.barcode ?? "—"],
    ["SKU", product.sku ?? "—"],
    ["Low-stock alert at", `${product.reorderLevel} units`],
    ["Expiry date", product.expiryDate ? <span className="flex items-center gap-2">{fmtDate(product.expiryDate)} <ExpiryBadge p={product} /></span> : "—"],
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full flex-col bg-white shadow-xl sm:max-w-md">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-slate-900">{product.name}</h2>
            <div className="mt-2"><StockBadge p={product} /></div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div className="rounded-xl bg-slate-50 p-4 text-center">
            <p className="text-sm text-slate-500">In stock</p>
            <p className="text-4xl font-semibold text-slate-900">{product.quantity}</p>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900">{v}</dd></div>
            ))}
          </dl>

          {can(user, "inventory.update") && (
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Adjust stock</p>
              <div className="flex gap-2">
                <input type="number" min="1" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="Qty"
                  className="h-11 w-24 rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                <Button variant="secondary" disabled={busy} onClick={() => adjust(1)}><Plus className="h-4 w-4" /> Add</Button>
                <Button variant="secondary" disabled={busy} onClick={() => adjust(-1)}><Minus className="h-4 w-4" /> Remove</Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 p-5">
          {can(user, "purchaseOrders.create") && <Button onClick={onOrder}><Truck className="h-4 w-4" /> Order Stock</Button>}
          {can(user, "inventory.update") && <Button variant="secondary" onClick={onEdit}><Pencil className="h-4 w-4" /> Edit</Button>}
          {can(user, "inventory.delete") && <Button variant="ghost" className="ml-auto text-red-600 hover:bg-red-50" onClick={remove}><Trash2 className="h-4 w-4" /></Button>}
        </div>
      </aside>
    </div>
  );
}
