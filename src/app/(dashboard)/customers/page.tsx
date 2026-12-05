"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Plus, Search, UserCheck, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Column, DataTable } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { CustomerModal } from "@/components/customers/CustomerModal";
import { CustomerPanel } from "@/components/customers/CustomerPanel";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { naira } from "@/lib/format";
import { Paged, can, fmtDate } from "@/lib/inventory";
import { CUSTOMER_STATUS, Customer, CustomerStats } from "@/lib/customers";
import { initials } from "@/lib/team";

const PAGE_SIZE = 10;
const Avatar = ({ name }: { name: string }) => <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600">{initials(name)}</span>;

export default function CustomersPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [data, setData] = useState<Paged<Customer> | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; fullName: string; phone: string | null; email: string | null } | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const initialSearch = new URLSearchParams(window.location.search).get("search");

    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, []);

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); }, []);
  const reload = () => setRefresh((n) => n + 1);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { api<CustomerStats>("/customers/stats").then(setStats).catch((e) => setError(e.message)); }, [refresh]);
  useEffect(() => {
    const q = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (debounced) q.set("search", debounced);
    api<Paged<Customer>>(`/customers?${q}`).then((r) => { setData(r); setError(""); }).catch((e) => setError(e.message));
  }, [page, debounced, refresh]);

  const cols: Column<Customer>[] = [
    { key: "name", header: "Customer", render: (c) => <div className="flex items-center gap-3"><Avatar name={c.fullName} /><p className="truncate font-medium text-slate-900">{c.fullName}</p></div> },
    { key: "phone", header: "Phone", render: (c) => c.phone ?? "—" },
    { key: "email", header: "Email", render: (c) => <span className="text-slate-600">{c.email ?? "—"}</span> },
    { key: "spent", header: "Total Spent", render: (c) => <span className="font-medium">{naira(c.totalSpent)}</span> },
    { key: "last", header: "Last Purchase", render: (c) => <span className="text-slate-600">{c.lastPurchase ? fmtDate(c.lastPurchase) : "—"}</span> },
    { key: "status", header: "Status", render: (c) => <Badge tone={CUSTOMER_STATUS[c.status].tone}>{CUSTOMER_STATUS[c.status].label}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Customers" subtitle="Manage your customers and their purchase history"
        actions={can(user, "customers.register") && <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" /> Add Customer</Button>} />

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <StatCard label="Total Customers" value={stats.total.toLocaleString()} icon={Users} tone="blue" />
          <StatCard label="Active (last 90 days)" value={stats.active.toLocaleString()} icon={UserCheck} tone="green" />
          <div className="col-span-2 lg:col-span-1"><StatCard label="New This Month" value={stats.newThisMonth.toLocaleString()} icon={UserPlus} tone="purple" /></div>
        </div>
      )}

      <div className="relative mb-4 sm:max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9" placeholder="Search by name, phone or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <DataTable columns={cols} rows={data?.items ?? []} onRowClick={(c) => setSelected(c.id)}
        empty={debounced ? "No customers match your search." : "No customers yet. Click “Add Customer” to register your first one."}
        renderCard={(c) => (
          <div className="flex items-center gap-3">
            <Avatar name={c.fullName} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold text-slate-900">{c.fullName}</p><Badge tone={CUSTOMER_STATUS[c.status].tone}>{CUSTOMER_STATUS[c.status].label}</Badge></div>
              <p className="text-sm text-slate-500">{c.phone ?? c.email ?? "No contact"}</p>
              <p className="text-xs text-slate-500">Spent <b className="text-slate-800">{naira(c.totalSpent)}</b></p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
          </div>)} />
      {data && data.total > 0 && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />}

      {selected && <CustomerPanel id={selected} version={refresh} onClose={() => setSelected(null)} onChanged={reload} notify={notify}
        onEdit={(c) => { setEditing(c); setFormOpen(true); }} />}
      <CustomerModal open={formOpen} customer={editing} onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); notify(editing ? "Customer updated" : "Customer added"); reload(); }} />
    </>
  );
}
