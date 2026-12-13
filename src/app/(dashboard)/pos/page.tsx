"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, CreditCard, History, Landmark, Minus, Plus, Search, ShoppingCart, Trash2, UserRound, X } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ReceiptModal } from "@/components/pos/Receipt";
import { RecentSalesModal } from "@/components/pos/RecentSalesModal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, naira } from "@/lib/format";
import { Category, Paged, can } from "@/lib/inventory";
import { CartLine, ReceiptData, SellableProduct } from "@/lib/pos";

interface CustomerHit { id: string; fullName: string; phone: string | null }
const PAYMENTS = [["CASH", "Cash", Banknote], ["TRANSFER", "Transfer", Landmark], ["CARD", "Card", CreditCard]] as const;

export default function PosPage() {
  const { user } = useAuth();
  const searchRef = useRef<HTMLInputElement>(null);
  const [products, setProducts] = useState<SellableProduct[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<CustomerHit | null>(null);
  const [custQuery, setCustQuery] = useState("");
  const [custHits, setCustHits] = useState<CustomerHit[]>([]);
  const [discount, setDiscount] = useState("");
  const [payment, setPayment] = useState<"CASH" | "TRANSFER" | "CARD">("CASH");
  const [tendered, setTendered] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [recentOpen, setRecentOpen] = useState(false);
  const [initialSaleId, setInitialSaleId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 2500); }, []);
  useEffect(() => {
    const saleId = new URLSearchParams(window.location.search).get("saleId");

    if (saleId) {
      setInitialSaleId(saleId);
      setRecentOpen(true);
    }
  }, []);

  useEffect(() => { const t = setTimeout(() => setDebounced(search.trim()), 250); return () => clearTimeout(t); }, [search]);
  useEffect(() => { api<Category[]>("/categories").then(setCats).catch(() => { }); }, []);
  useEffect(() => {
    const q = new URLSearchParams();
    if (debounced) q.set("search", debounced);
    if (categoryId) q.set("categoryId", categoryId);
    setLoading(true);
    api<SellableProduct[]>(`/sales/products?${q}`)
      .then((r) => { setProducts(r); setCatalogError(""); })
      .catch((e) => setCatalogError(e.message || "Could not load products. Please try again."))
      .finally(() => setLoading(false));
  }, [debounced, categoryId, refresh]);

  useEffect(() => {
    if (!custQuery.trim()) return setCustHits([]);
    const t = setTimeout(() => api<Paged<CustomerHit>>(`/customers?search=${encodeURIComponent(custQuery.trim())}&pageSize=5`).then((r) => setCustHits(r.items)).catch(() => setCustHits([])), 250);
    return () => clearTimeout(t);
  }, [custQuery]);

  const sellable = (p: SellableProduct) => p.quantity > 0 && p.expiry !== "expired";

  function add(p: SellableProduct) {
    if (!sellable(p)) return notify(p.expiry === "expired" ? "This product has expired" : "Out of stock");
    const line = cart.find((l) => l.product.id === p.id);
    const have = line?.qty ?? 0;
    if (have + 1 > p.quantity) return notify(`Only ${p.quantity} in stock`);
    setCart(line ? cart.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l)) : [...cart, { product: p, qty: 1 }]);
  }
  const setQty = (id: string, qty: number) => {
    const line = cart.find((l) => l.product.id === id);
    if (!line) return;
    if (qty <= 0) return setCart(cart.filter((l) => l.product.id !== id));
    if (qty > line.product.quantity) return notify(`Only ${line.product.quantity} in stock`);
    setCart(cart.map((l) => (l.product.id === id ? { ...l, qty } : l)));
  };

  // Barcode scanners "type" the code then press Enter: look it up right away and add it.
  async function onSearchEnter() {
    const code = search.trim();
    if (!code) return;
    try {
      const hits = await api<SellableProduct[]>(`/sales/products?search=${encodeURIComponent(code)}`);
      const hit = hits.find((h) => h.barcode === code) ?? (hits.length === 1 ? hits[0] : null);
      if (hit) { add(hit); setSearch(""); } else notify(hits.length ? "Several matches. Tap the one you want." : "No product found");
    } catch (e: any) { notify(e.message); }
  }

  const subtotal = cart.reduce((s, l) => s + l.product.price * l.qty, 0);
  const disc = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const total = Math.round((subtotal - disc) * 100) / 100;
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const change = payment === "CASH" && Number(tendered) > 0 ? Number(tendered) - total : null;

  async function charge() {
    setError(""); setSaving(true);
    try {
      const r = await api<ReceiptData>("/sales", {
        method: "POST", body: JSON.stringify({
          items: cart.map((l) => ({ productId: l.product.id, quantity: l.qty })),
          customerId: customer?.id ?? null, discount: disc, paymentMethod: payment,
        })
      });
      setReceipt(r); setCart([]); setCustomer(null); setCustQuery(""); setDiscount(""); setTendered(""); setCartOpen(false); setRefresh((n) => n + 1);
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }

  const cartPanel = (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-100 p-4">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900"><ShoppingCart className="h-5 w-5 text-brand-600" /> Current sale {count > 0 && <Badge tone="blue">{count}</Badge>}</h2>
        <button onClick={() => setCartOpen(false)} aria-label="Close cart" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"><X className="h-5 w-5" /></button>
      </div>

      <div className="max-h-[38vh] flex-1 overflow-y-auto lg:max-h-[34vh]">
        {cart.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">Scan or tap a product to start a sale.</p> : (
          <ul className="divide-y divide-slate-100">
            {cart.map((l) => (
              <li key={l.product.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-900">{l.product.name}</p><p className="text-xs text-slate-500">{naira(l.product.price)} each</p></div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setQty(l.product.id, l.qty - 1)} aria-label="Decrease" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-8 text-center text-sm font-semibold">{l.qty}</span>
                  <button onClick={() => setQty(l.product.id, l.qty + 1)} aria-label="Increase" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" /></button>
                </div>
                <span className="w-20 text-right text-sm font-semibold">{naira(l.product.price * l.qty)}</span>
                <button onClick={() => setQty(l.product.id, 0)} aria-label="Remove" className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-4 border-t border-slate-100 p-4">
        {/* Customer */}
        {customer ? (
          <div className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm"><span className="flex items-center gap-2 font-medium text-brand-700"><UserRound className="h-4 w-4" />{customer.fullName}</span><button onClick={() => setCustomer(null)} aria-label="Remove customer" className="text-brand-700"><X className="h-4 w-4" /></button></div>
        ) : can(user, "customers.view") ? (
          <div className="relative">
            <Input value={custQuery} onChange={(e) => setCustQuery(e.target.value)} placeholder="Attach customer (optional)…" className="h-10" />
            {custHits.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                {custHits.map((c) => <li key={c.id}><button onClick={() => { setCustomer(c); setCustQuery(""); setCustHits([]); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50">{c.fullName}<span className="ml-2 text-xs text-slate-400">{c.phone}</span></button></li>)}
              </ul>
            )}
          </div>
        ) : null}

        {can(user, "sales.discount") && (
          <div className="flex items-center gap-3"><label className="text-sm text-slate-600" htmlFor="disc">Discount (₦)</label>
            <Input id="disc" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="h-10 w-32" placeholder="0" /></div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {PAYMENTS.map(([k, label, Icon]) => (
            <button key={k} onClick={() => setPayment(k)} className={cn("flex flex-col items-center gap-1 rounded-lg border py-2 text-xs font-medium", payment === k ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:bg-slate-50")}><Icon className="h-5 w-5" />{label}</button>
          ))}
        </div>

        {payment === "CASH" && (
          <div className="flex items-center gap-3"><label className="text-sm text-slate-600" htmlFor="tend">Cash received</label>
            <Input id="tend" type="number" min="0" value={tendered} onChange={(e) => setTendered(e.target.value)} className="h-10 w-32" placeholder="₦" />
            {change !== null && <span className={cn("text-sm font-semibold", change < 0 ? "text-red-600" : "text-emerald-600")}>{change < 0 ? `Short ${naira(-change)}` : `Change ${naira(change)}`}</span>}</div>
        )}

        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{naira(subtotal)}</span></div>
          {disc > 0 && <div className="flex justify-between text-slate-600"><span>Discount</span><span>-{naira(disc)}</span></div>}
          <div className="flex justify-between text-lg font-semibold text-slate-900"><span>Total</span><span>{naira(total)}</span></div>
        </div>
        {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <Button size="lg" className="w-full" disabled={cart.length === 0} loading={saving} onClick={charge}>Charge {naira(total)}</Button>
        {cart.length > 0 && <button onClick={() => setCart([])} className="w-full text-center text-xs text-slate-500 hover:text-red-600">Clear sale</button>}
      </div>
    </div>
  );

  return (
    <div className="pb-20 lg:pb-0">
      <PageHeader title="Point of Sale" subtitle="Scan or tap products to make a sale"
        actions={<Button variant="secondary" onClick={() => setRecentOpen(true)}><History className="h-4 w-4" /> Recent sales</Button>} />
      {notice && <div className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg lg:bottom-6">{notice}</div>}

      <div className="grid gap-4 lg:grid-cols-[1fr_390px]">
        <section>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input ref={searchRef} autoFocus className="pl-9" placeholder="Search name or scan barcode, then press Enter…" value={search}
              onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onSearchEnter())} />
          </div>
          {cats.length > 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {[{ id: "", name: "All" }, ...cats].map((c) => (
                <button key={c.id} onClick={() => setCategoryId(c.id)} className={cn("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium", categoryId === c.id ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")}>{c.name}</button>
              ))}
            </div>
          )}
          {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading products…</p> : catalogError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
              <p>{catalogError}</p>
              <Button variant="secondary" size="sm" onClick={() => setRefresh((r) => r + 1)}>Retry</Button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{debounced || categoryId ? "No products match." : "No products yet. Add some in Inventory first."}</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => {
                const ok = sellable(p);
                return (
                  <button key={p.id} onClick={() => add(p)} disabled={!ok}
                    className={cn("rounded-xl border bg-white p-3 text-left shadow-card transition", ok ? "border-slate-200 hover:border-brand-500 hover:shadow" : "cursor-not-allowed border-slate-200 opacity-50")}>
                    <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="mt-1 text-base font-semibold text-brand-600">{naira(p.price)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className={cn("text-xs", p.quantity <= 0 ? "text-red-600" : "text-slate-500")}>{p.quantity <= 0 ? "Out of stock" : `${p.quantity} left`}</span>
                      {p.expiry === "expired" && <Badge tone="red">Expired</Badge>}
                      {(p.expiry === "critical" || p.expiry === "warning") && <Badge tone={p.expiry === "critical" ? "red" : "amber"}>Exp {p.daysToExpiry}d</Badge>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Cart: side panel on large screens, bottom sheet on phones */}
        <div className={cn(cartOpen ? "fixed inset-0 z-50 flex items-end bg-slate-900/50 lg:static lg:block lg:bg-transparent" : "hidden lg:block")} onClick={() => setCartOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:rounded-xl lg:border lg:border-slate-200 lg:shadow-card">{cartPanel}</div>
        </div>
      </div>


      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 lg:hidden">
        <Button size="lg" className="w-full" onClick={() => setCartOpen(true)}><ShoppingCart className="h-5 w-5" /> {count > 0 ? `View cart (${count}) · ${naira(total)}` : "View cart"}</Button>
      </div>


      <ReceiptModal receipt={receipt} onClose={() => { setReceipt(null); searchRef.current?.focus(); }} />
      <RecentSalesModal
        open={recentOpen}
        initialSaleId={initialSaleId}
        onClose={() => {
          setRecentOpen(false);
          setInitialSaleId(null);
          window.history.replaceState(null, "", "/pos");
        }}
      />
    </div>
  );
}
