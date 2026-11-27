"use client";
import { useCallback, useEffect, useState } from "react";
import { Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { Category, can } from "@/lib/inventory";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export function CategoriesTab({ notify, onChanged, onPick }: {
  notify: (m: string) => void; onChanged: () => void; onPick: (categoryId: string) => void;
}) {
  const { user } = useAuth();
  const ask = useConfirm();
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => api<Category[]>("/categories").then(setCats).catch((e) => notify(e.message)).finally(() => setLoading(false)), [notify]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try { await api("/categories", { method: "POST", body: JSON.stringify({ name }) }); setName(""); await load(); onChanged(); notify("Category added"); }
    catch (err: any) { notify(err.message); }
  }
  async function remove(c: Category) {
    if (!(await ask({ title: "Delete this category?", message: `The “${c.name}” category will be removed. This only works for categories with no products.`, confirmLabel: "Delete category", tone: "danger" }))) return;
    try { await api(`/categories/${c.id}`, { method: "DELETE" }); await load(); onChanged(); notify("Category deleted"); }
    catch (err: any) { notify(err.message); }
  }

  return (
    <div className="space-y-4">
      {can(user, "inventory.update") && (
        <form onSubmit={add} className="flex gap-2 sm:max-w-md">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name (e.g. Drinks)" />
          <Button type="submit">Add</Button>
        </form>
      )}
      {loading ? <p className="text-sm text-slate-500">Loading…</p> : cats.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No categories yet. Add your first one above.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <button onClick={() => onPick(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Tag className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{c.name}</span><span className="text-xs text-slate-500">{c.productCount} products</span></span>
              </button>
              {can(user, "inventory.delete") && <button onClick={() => remove(c)} aria-label="Delete category" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
