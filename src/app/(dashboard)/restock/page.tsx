"use client";
import { useCallback, useEffect, useState } from "react";
import { Building2, ChevronRight, Clock, Pencil, Plus, Trash2, Truck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Column, DataTable } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { PurchaseOrderModal } from "@/components/inventory/PurchaseOrderModal";
import { StockBadge } from "@/components/inventory/badges";
import { OrderDetailPanel } from "@/components/restock/OrderDetailPanel";
import { SupplierModal } from "@/components/restock/SupplierModal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { cn, naira } from "@/lib/format";
import { Paged, Product, can, fmtDate } from "@/lib/inventory";
import { OrderRow, PO_STATUS, RestockStats, SupplierRow } from "@/lib/restock";

const PAGE_SIZE = 10;
type Tab = "orders" | "suppliers" | "alerts";

export default function RestockPage() {
  const { user } = useAuth();
  const ask = useConfirm();
  const [tab, setTab] = useState<Tab>("orders");
  const [stats, setStats] = useState<RestockStats | null>(null);
  const [orders, setOrders] = useState<Paged<OrderRow> | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [alerts, setAlerts] = useState<Product[]>([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");

  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [poOpen, setPoOpen] = useState(false);
  const [poProduct, setPoProduct] = useState<Product | null>(null);
  const [supOpen, setSupOpen] = useState(false);
  const [editSup, setEditSup] = useState<SupplierRow | null>(null);
  const [notice, setNotice] = useState("");

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); }, []);
  const reload = () => setRefresh((n) => n + 1);

  useEffect(() => {
    api<RestockStats>("/purchase-orders/stats").then(setStats).catch((e) => setError(e.message));
    api<SupplierRow[]>("/suppliers").then(setSuppliers).catch(() => {});
    if (can(user, "inventory.view")) api<Paged<Product>>("/products?status=restock&pageSize=50").then((r) => setAlerts(r.items)).catch(() => {});
  }, [refresh, user]);

  useEffect(() => {
    const q = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (status) q.set("status", status);
    api<Paged<OrderRow>>(`/purchase-orders?${q}`).then(setOrders).catch((e) => setError(e.message));
  }, [page, status, refresh]);

  const newOrder = (p: Product | null) => { setPoProduct(p); setPoOpen(true); };
  const editSupplier = (s: SupplierRow | null) => { setEditSup(s); setSupOpen(true); };

  async function removeSupplier(s: SupplierRow) {
    if (!(await ask({ title: "Delete this supplier?", message: `“${s.name}” will be removed from your suppliers list.`, confirmLabel: "Delete supplier", tone: "danger" }))) return;
    try { await api(`/suppliers/${s.id}`, { method: "DELETE" }); notify("Supplier deleted"); reload(); } catch (e: any) { notify(e.message); }
  }

  const orderCols: Column<OrderRow>[] = [
    { key: "no", header: "Order ID", render: (o) => <span className="font-medium text-slate-900">{o.number}</span> },
    { key: "sup", header: "Supplier", render: (o) => o.supplier },
    { key: "date", header: "Date", render: (o) => <span className="text-slate-600">{fmtDate(o.createdAt)}</span> },
    { key: "items", header: "Items", render: (o) => o.itemCount },
    { key: "status", header: "Status", render: (o) => <Badge tone={PO_STATUS[o.status].tone}>{PO_STATUS[o.status].label}</Badge> },
    { key: "total", header: "Total", className: "text-right", render: (o) => <span className="font-medium">{naira(o.total)}</span> },
  ];

  const supplierCols: Column<SupplierRow>[] = [
    { key: "name", header: "Supplier", render: (s) => <div><p className="font-medium text-slate-900">{s.name}</p>{s.address && <p className="text-xs text-slate-500">{s.address}</p>}</div> },
    { key: "phone", header: "Phone", render: (s) => s.phone ?? "—" },
    { key: "email", header: "Email", render: (s) => s.email ?? "—" },
    { key: "orders", header: "Orders", render: (s) => s.orderCount },
    { key: "actions", header: "Actions", className: "w-24", render: (s) => can(user, "suppliers.manage") ? (
      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
        <button aria-label="Edit" onClick={() => editSupplier(s)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
        <button aria-label="Delete" onClick={() => removeSupplier(s)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
      </div>) : null },
  ];

  const alertCols: Column<Product>[] = [
    { key: "name", header: "Product", render: (p) => <span className="font-medium text-slate-900">{p.name}</span> },
    { key: "qty", header: "In stock", render: (p) => <span className={cn("font-medium", p.status === "out" ? "text-red-600" : "text-amber-600")}>{p.quantity}</span> },
    { key: "min", header: "Alert level", render: (p) => p.reorderLevel },
    { key: "status", header: "Status", render: (p) => <StockBadge p={p} /> },
    { key: "act", header: "", className: "w-32", render: (p) => can(user, "purchaseOrders.create") ? (
      <Button size="sm" variant="secondary" onClick={() => newOrder(p)}><Truck className="h-4 w-4" /> Order</Button>) : null },
  ];

  const tabs: [Tab, string][] = [["orders", "Purchase Orders"], ["suppliers", "Suppliers"], ["alerts", `Stock Alerts${alerts.length ? ` (${alerts.length})` : ""}`]];

  return (
    <>
      <PageHeader title="Restock & Suppliers" subtitle="Manage purchase orders and suppliers"
        actions={<>
          {tab === "suppliers" && <Button variant="secondary" onClick={() => editSupplier(null)}><Plus className="h-4 w-4" /> Add Supplier</Button>}
          {can(user, "purchaseOrders.create") && <Button onClick={() => newOrder(null)}><Plus className="h-4 w-4" /> New Purchase Order</Button>}
        </>} />

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <StatCard label="Pending Orders" value={String(stats.pending)} icon={Clock} tone="amber" />
          <StatCard label="This Month Purchases" value={naira(stats.monthTotal)} icon={Wallet} tone="blue" />
          <div className="col-span-2 lg:col-span-1"><StatCard label="Total Suppliers" value={String(stats.suppliers)} icon={Building2} tone="green" /></div>
        </div>
      )}

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium", tab === k ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500 hover:text-slate-800")}>{label}</button>
        ))}
      </div>

      {tab === "orders" && (
        <>
          <div className="mb-4 sm:w-56">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Order status">
              <option value="">All Status</option><option value="PENDING">Pending</option>
              <option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option>
            </Select>
          </div>
          <DataTable columns={orderCols} rows={orders?.items ?? []} onRowClick={(o) => setOpenOrder(o.id)}
            empty={status ? "No orders with that status." : "No purchase orders yet. Click “New Purchase Order” to create one."}
            renderCard={(o) => (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><p className="font-semibold text-slate-900">{o.number}</p><Badge tone={PO_STATUS[o.status].tone}>{PO_STATUS[o.status].label}</Badge></div>
                  <p className="text-sm text-slate-600">{o.supplier}</p>
                  <p className="mt-1 text-xs text-slate-500">{fmtDate(o.createdAt)} · {o.itemCount} item{o.itemCount > 1 ? "s" : ""} · <b className="text-slate-800">{naira(o.total)}</b></p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
              </div>)} />
          {orders && orders.total > 0 && <Pagination page={page} pageSize={PAGE_SIZE} total={orders.total} onChange={setPage} />}
        </>
      )}

      {tab === "suppliers" && (
        <DataTable columns={supplierCols} rows={suppliers}
          onRowClick={can(user, "suppliers.manage") ? editSupplier : undefined}
          empty="No suppliers yet. Click “Add Supplier”." />
      )}

      {tab === "alerts" && (
        <>
          {alerts.length > 0 && can(user, "purchaseOrders.create") && (
            <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
              <span><b>{alerts.length}</b> product{alerts.length > 1 ? "s are" : " is"} low or out of stock.</span>
              <Button size="sm" onClick={() => newOrder(null)}><Truck className="h-4 w-4" /> Create order for all</Button>
            </div>
          )}
          <DataTable columns={alertCols} rows={alerts} empty="Everything is well stocked. 🎉"
            renderCard={(p) => (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{p.name}</p><p className="text-sm text-slate-500">{p.quantity} left · alert at {p.reorderLevel}</p><div className="mt-2"><StockBadge p={p} /></div></div>
                {can(user, "purchaseOrders.create") && <Button size="sm" variant="secondary" onClick={() => newOrder(p)}>Order</Button>}
              </div>)} />
        </>
      )}

      {openOrder && <OrderDetailPanel id={openOrder} onClose={() => setOpenOrder(null)} onChanged={reload} notify={notify} />}
      <SupplierModal open={supOpen} supplier={editSup} onClose={() => setSupOpen(false)}
        onSaved={() => { setSupOpen(false); notify(editSup ? "Supplier updated" : "Supplier added"); reload(); }} />
      <PurchaseOrderModal open={poOpen} product={poProduct} onClose={() => setPoOpen(false)}
        onCreated={(n) => { setPoOpen(false); setTab("orders"); setStatus(""); setPage(1); notify(`Purchase order ${n} created`); reload(); }} />
    </>
  );
}
