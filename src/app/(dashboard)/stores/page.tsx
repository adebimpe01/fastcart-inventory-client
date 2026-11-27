"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight, MapPin, Pencil, Plus, Power, Store as StoreIcon, Wallet, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Column, DataTable } from "@/components/ui/DataTable";
import { StoreModal } from "@/components/stores/StoreModal";
import { api } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { naira } from "@/lib/format";
import { StoreRow } from "@/lib/stores";

export default function StoresPage() {
    const ask = useConfirm();
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StoreRow | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState("");

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); }, []);
  useEffect(() => {
    api<StoreRow[]>("/stores?all=1").then((r) => { setStores(r); setError(""); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [refresh]);

  const edit = (s: StoreRow | null) => { setEditing(s); setOpen(true); };
  async function toggle(s: StoreRow) {
    if (s.active && !(await ask({ title: "Deactivate this store?", message: `“${s.name}” will be hidden from store pickers and can’t be used for new sales or orders. You can reactivate it any time.`, confirmLabel: "Deactivate store", tone: "danger" }))) return;
    try { await api(`/stores/${s.id}`, { method: "PATCH", body: JSON.stringify({ active: !s.active }) }); notify(s.active ? "Store deactivated" : "Store activated"); setRefresh((n) => n + 1); }
    catch (e: any) { notify(e.message); }
  }

  const active = stores.filter((s) => s.active).length;
  const revenue = stores.reduce((a, s) => a + s.revenue, 0);
  const Actions = ({ s }: { s: StoreRow }) => (
    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
      <button aria-label="Edit" onClick={() => edit(s)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
      {!s.isMain && <button aria-label={s.active ? "Deactivate" : "Activate"} onClick={() => toggle(s)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Power className="h-4 w-4" /></button>}
    </div>
  );
  const status = (s: StoreRow) => <Badge tone={s.active ? "green" : "gray"}>{s.active ? "Active" : "Inactive"}</Badge>;

  const cols: Column<StoreRow>[] = [
    { key: "name", header: "Store Name", render: (s) => <div className="flex items-center gap-2"><span className="font-medium text-slate-900">{s.name}</span>{s.isMain && <Badge tone="blue">Main</Badge>}</div> },
    { key: "loc", header: "Location", render: (s) => <span className="text-slate-600">{s.location ?? "—"}</span> },
    { key: "mgr", header: "Manager", render: (s) => s.manager?.fullName ?? <span className="text-slate-400">Not assigned</span> },
    { key: "emp", header: "Staff", render: (s) => s.employeeCount },
    { key: "rev", header: "Revenue", render: (s) => <span className="font-medium">{naira(s.revenue)}</span> },
    { key: "status", header: "Status", render: status },
    { key: "act", header: "Actions", className: "w-24", render: (s) => <Actions s={s} /> },
  ];

  return (
    <>
      <PageHeader title="Manage Stores" subtitle="Manage your store branches" actions={<Button onClick={() => edit(null)}><Plus className="h-4 w-4" /> Add Store</Button>} />
      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard label="Total Stores" value={String(stores.length)} icon={StoreIcon} tone="blue" />
        <StatCard label="Active Stores" value={String(active)} icon={CheckCircle2} tone="green" />
        <div className="col-span-2 lg:col-span-1"><StatCard label="Total Revenue" value={naira(revenue)} icon={Wallet} tone="purple" /></div>
      </div>

      {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading stores…</p> : (
        <DataTable columns={cols} rows={stores} onRowClick={edit} empty="No stores yet."
          renderCard={(s) => (
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><StoreIcon className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold text-slate-900">{s.name}{s.isMain && " · Main"}</p>{status(s)}</div>
                <p className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{s.location ?? "No location"}</p>
                <p className="text-xs text-slate-500">Manager: {s.manager?.fullName ?? "Not assigned"} · {s.employeeCount} staff</p>
              </div>
              <div onClick={(e) => e.stopPropagation()}><Actions s={s} /></div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
            </div>)} />
      )}
      <StoreModal open={open} store={editing} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); notify(editing ? "Store updated" : "Store added"); setRefresh((n) => n + 1); }} />
    </>
  );
}
