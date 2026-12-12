"use client";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Package, Pencil, Plus, Search, Truck, Upload, XCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Column, DataTable } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { ProductFormModal } from "@/components/inventory/ProductFormModal";
import { ImportProductsModal } from "@/components/inventory/ImportProductsModal";
import { ProductDetailPanel } from "@/components/inventory/ProductDetailPanel";
import { PurchaseOrderModal } from "@/components/inventory/PurchaseOrderModal";
import { CategoriesTab } from "@/components/inventory/CategoriesTab";
import { ExpiryBadge, StockBadge } from "@/components/inventory/badges";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { naira, cn } from "@/lib/format";
import { Category, Paged, Product, Stats, can } from "@/lib/inventory";

const PAGE_SIZE = 10;
type StatusFilter = "" | "in" | "low" | "out" | "soon";

const Avatar = ({ name }: { name: string }) => (
  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 font-semibold text-brand-600">{name.charAt(0).toUpperCase()}</span>
);

export default function InventoryPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [data, setData] = useState<Paged<Product> | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCategories, setShowCategories] = useState(false);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const [selected, setSelected] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [poOpen, setPoOpen] = useState(false);
  const [poProduct, setPoProduct] = useState<Product | null>(null);
  const [importOpen, setImportOpen] = useState(false);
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

  useEffect(() => { api<Stats>("/products/stats").then(setStats).catch(() => { }); api<Category[]>("/categories").then(setCats).catch(() => { }); }, [refresh]);

  useEffect(() => {
    if (showCategories) return;
    setLoading(true);
    const q = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (debounced) q.set("search", debounced);
    if (categoryId) q.set("categoryId", categoryId);
    if (status) q.set("status", status);
    api<Paged<Product>>(`/products?${q}`)
      .then((r) => { setData(r); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, debounced, categoryId, status, refresh, showCategories]);

  const tab = showCategories ? "categories" : status === "low" ? "low" : status === "out" ? "out" : "all";
  const goTab = (t: string) => {
    setPage(1);
    if (t === "categories") return setShowCategories(true);
    setShowCategories(false);
    setStatus(t === "low" ? "low" : t === "out" ? "out" : "");
  };
  const filterBy = (s: StatusFilter) => { setShowCategories(false); setStatus(s); setPage(1); };

  const openOrder = (p: Product | null) => { setPoProduct(p); setPoOpen(true); };
  const openEdit = (p: Product | null) => { setEditing(p); setFormOpen(true); };

  const columns: Column<Product>[] = [
    {
      key: "name", header: "Product", render: (p) => (
        <div className="flex items-center gap-3"><Avatar name={p.name} />
          <div className="min-w-0"><p className="truncate font-medium text-slate-900">{p.name}</p>
            {(p.barcode || p.sku) && <p className="truncate text-xs text-slate-500">{p.barcode ?? p.sku}</p>}</div></div>)
    },
    { key: "cat", header: "Category", render: (p) => <span className="text-slate-600">{p.category?.name ?? "—"}</span> },
    { key: "price", header: "Price", render: (p) => <span className="font-medium">{naira(p.price)}</span> },
    { key: "qty", header: "Stock", render: (p) => <span className={cn("font-medium", p.status !== "in" && (p.status === "out" ? "text-red-600" : "text-amber-600"))}>{p.quantity}</span> },
    { key: "status", header: "Status", render: (p) => <StockBadge p={p} /> },
    { key: "expiry", header: "Expiry", render: (p) => <ExpiryBadge p={p} /> },
    {
      key: "actions", header: "Actions", className: "w-28", render: (p) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          {can(user, "inventory.update") && <button aria-label="Edit" onClick={() => openEdit(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>}
          {can(user, "purchaseOrders.create") && <button aria-label="Order stock" onClick={() => openOrder(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Truck className="h-4 w-4" /></button>}
        </div>)
    },
  ];

  const tabs = [["all", "All Products"], ["low", "Low Stock"], ["out", "Out of Stock"], ["categories", "Categories"]];
  const cards: [string, string, any, any, StatusFilter][] = stats ? [
    ["Total Products", String(stats.total), Package, "blue", ""],
    ["In Stock", String(stats.inStock), CheckCircle2, "green", "in"],
    ["Low Stock", String(stats.low), AlertTriangle, "amber", "low"],
    ["Out of Stock", String(stats.out), XCircle, "red", "out"],
  ] : [];

  return (
    <>
      <PageHeader title="Inventory" subtitle="Manage your products and stock levels"
        actions={<>
          {can(user, "purchaseOrders.create") && <Button variant="secondary" onClick={() => openOrder(null)}><Truck className="h-4 w-4" /> Order Stock</Button>}
          {can(user, "inventory.update") && <Button variant="secondary" onClick={() => setImportOpen(true)}><Upload className="h-4 w-4" /> Import</Button>}
          {can(user, "inventory.update") && <Button onClick={() => openEdit(null)}><Plus className="h-4 w-4" /> Add Product</Button>}
        </>} />

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}

      {stats && stats.expiring > 0 && (
        <button onClick={() => filterBy("soon")} className="mb-4 flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800">
          <Clock className="h-5 w-5 shrink-0" />
          <span className="flex-1"><b>{stats.expiring}</b> product{stats.expiring > 1 ? "s" : ""} expired or expiring within 30 days.</span>
          <span className="font-medium underline">Review</span>
        </button>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map(([label, value, icon, tone, f]) => (
          <button key={label} onClick={() => filterBy(f)} className="text-left"><StatCard label={label} value={value} icon={icon} tone={tone} /></button>
        ))}
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => goTab(k)}
            className={cn(
              "shrink-0 whitespace-nowrap border-b-2 px-2.5 py-3 text-xs font-medium sm:px-4 sm:text-sm",
              tab === k
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}>{label}</button>
        ))}
      </div>

      {showCategories ? (
        <CategoriesTab notify={notify} onChanged={reload} onPick={(id) => { setCategoryId(id); setShowCategories(false); setStatus(""); setPage(1); }} />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_200px]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9" placeholder="Search name, SKU or scan barcode…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} aria-label="Category">
              <option value="">All Categories</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={status} onChange={(e) => filterBy(e.target.value as StatusFilter)} aria-label="Stock status">
              <option value="">All Status</option><option value="in">In Stock</option><option value="low">Low Stock</option>
              <option value="out">Out of Stock</option><option value="soon">Expiring Soon</option>
            </Select>
          </div>

          {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          {loading && !data ? <p className="py-10 text-center text-sm text-slate-500">Loading products…</p> : (
            <div className={cn(loading && "opacity-60 transition-opacity")}>
              <DataTable
                columns={columns} rows={data?.items ?? []} onRowClick={setSelected}
                empty={debounced || categoryId || status ? "No products match your filters." : "No products yet. Click “Add Product” to create your first one."}
                renderCard={(p) => (
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{p.name}</p>
                      <p className="text-sm text-slate-500">{naira(p.price)} · {p.quantity} in stock</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5"><StockBadge p={p} />{p.expiry !== "none" && <ExpiryBadge p={p} />}</div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
                  </div>)}
              />
              {data && data.total > 0 && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />}
            </div>
          )}
        </>
      )}

      {selected && (
        <ProductDetailPanel product={selected} onClose={() => setSelected(null)}
          onEdit={() => openEdit(selected)} onOrder={() => openOrder(selected)}
          onChanged={(p) => { setSelected(p); reload(); }} notify={notify} />
      )}
      <ProductFormModal open={formOpen} product={editing} onClose={() => setFormOpen(false)}
        onSaved={(p) => { setFormOpen(false); if (selected) setSelected(p); reload(); notify(editing ? "Product updated" : "Product added"); }} />
      <PurchaseOrderModal open={poOpen} product={poProduct} onClose={() => setPoOpen(false)}
        onCreated={(n) => { setPoOpen(false); notify(`Purchase order ${n} created`); }} />
      <ImportProductsModal open={importOpen} onClose={() => setImportOpen(false)}
        onImported={(m) => { setImportOpen(false); reload(); notify(m); }} />
    </>
  );
}
