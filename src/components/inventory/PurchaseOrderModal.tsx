"use client";
import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { naira } from "@/lib/format";
import { Paged, Product } from "@/lib/inventory";

interface Supplier { id: string; name: string }
interface Line { productId: string; quantity: string; unitCost: string }

const suggestQty = (p: Product) => Math.max(p.reorderLevel * 2 - p.quantity, 1);
const toLine = (p: Product): Line => ({ productId: p.id, quantity: String(suggestQty(p)), unitCost: String(p.costPrice ?? p.price) });

// product given  -> order that product.  No product -> pre-fill with everything low / out of stock.
export function PurchaseOrderModal({ open, product, onClose, onCreated }: {
  open: boolean; product: Product | null; onClose: () => void; onCreated: (number: string) => void;
}) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [newSupplier, setNewSupplier] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(""); setSupplierId(""); setNewSupplier(""); setExpectedAt(""); setNotes(""); setLines([]);
    Promise.all([
      api<Supplier[]>("/suppliers").catch(() => []),
      api<Paged<Product>>("/products?pageSize=200").then((r) => r.items).catch(() => [] as Product[]),
      product ? Promise.resolve(null) : api<Paged<Product>>("/products?status=restock&pageSize=10").then((r) => r.items).catch(() => [] as Product[]),
    ]).then(([s, all, restock]) => {
      setSuppliers(s as Supplier[]); setProducts(all as Product[]);
      setLines(product ? [toLine(product)] : ((restock as Product[]) ?? []).map(toLine));
    });
  }, [open, product]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const total = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitCost) || 0), 0);

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pickProduct = (i: number, id: string) => {
    const p = byId.get(id);
    setLine(i, { productId: id, ...(p ? { quantity: String(suggestQty(p)), unitCost: String(p.costPrice ?? p.price) } : {}) });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const items = lines.filter((l) => l.productId).map((l) => ({ productId: l.productId, quantity: Number(l.quantity), unitCost: Number(l.unitCost) }));
    if (!supplierId) return setError("Choose a supplier");
    if (supplierId === "__new" && !newSupplier.trim()) return setError("Enter the new supplier's name");
    if (items.length === 0 || items.some((i) => !(i.quantity >= 1))) return setError("Add at least one product with a quantity");

    setSaving(true);
    try {
      let sid = supplierId;
      if (sid === "__new") sid = (await api<Supplier>("/suppliers", { method: "POST", body: JSON.stringify({ name: newSupplier }) })).id;
      const po = await api<{ number: string }>("/purchase-orders", {
        method: "POST", body: JSON.stringify({ supplierId: sid, expectedAt: expectedAt || null, notes: notes || null, items }),
      });
      onCreated(po.number);
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="New Purchase Order" size="xl"
      footer={<>
        <div className="mr-auto self-center text-sm text-slate-500">Total: <b className="text-slate-900">{naira(total)}</b></div>
        <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="po-form" loading={saving}>Create Order</Button>
      </>}>
      <form id="po-form" onSubmit={submit} className="space-y-5">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier" required>
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              <option value="__new">+ New supplier…</option>
            </Select>
          </Field>
          {supplierId === "__new"
            ? <Field label="New supplier name" required><Input value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} placeholder="e.g. Mega Suppliers" /></Field>
            : <Field label="Expected delivery"><Input type="date" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} /></Field>}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Items</p>
          <div className="space-y-3">
            {lines.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">No items yet. Add a product below.</p>}
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12 sm:border-0 sm:p-0">
                <div className="col-span-2 sm:col-span-6">
                  <Select value={l.productId} onChange={(e) => pickProduct(i, e.target.value)} aria-label="Product">
                    <option value="">Select product</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.quantity} in stock)</option>)}
                  </Select>
                </div>
                <div className="sm:col-span-2"><Input type="number" min="1" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} placeholder="Qty" aria-label="Quantity" /></div>
                <div className="sm:col-span-3"><Input type="number" min="0" step="any" value={l.unitCost} onChange={(e) => setLine(i, { unitCost: e.target.value })} placeholder="Unit cost ₦" aria-label="Unit cost" /></div>
                <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Remove item"
                  className="col-span-2 grid h-11 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 sm:col-span-1"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setLines((ls) => [...ls, { productId: "", quantity: "1", unitCost: "" }])}>
            <Plus className="h-4 w-4" /> Add product
          </Button>
        </div>

        <Field label="Notes (optional)"><Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, payment terms…" /></Field>
      </form>
    </Modal>
  );
}
