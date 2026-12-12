
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Search, Package, Store as StoreIcon, Users, Receipt, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { api, getActiveStoreId, setActiveStoreId } from "@/lib/api";
import { cn, naira } from "@/lib/format";

interface SearchProduct {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
}

interface SearchCustomer {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
}

interface SearchSale {
  id: string;
  receiptNo: string | null;
  total: number;
  paymentMethod: string;
  createdAt: string;
  customer: { fullName: string } | null;
  cashier: { fullName: string } | null;
}

interface SearchResponse {
  products: SearchProduct[];
  customers: SearchCustomer[];
  sales: SearchSale[];
}

interface AppNotification {
  id: string;
  type: string;
  title: string;
  detail: string;
  href: string;
  severity: "red" | "amber" | "blue";
}

interface StoreOption {
  id: string;
  name: string;
  isMain: boolean;
  active: boolean;
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [activeStore, setActiveStore] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse>({
    products: [],
    customers: [],
    sales: [],
  });
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [showResults, setShowResults] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("fc_read_notifs") ?? "[]");
      if (Array.isArray(saved)) setReadIds(saved);
    } catch { }
    setActiveStore(getActiveStoreId());
    api<{ count: number; items: AppNotification[] }>("/notifications")
      .then((r) => setNotifs(r.items))
      .catch(() => { });
    if (user && !user.storeId) {
      api<StoreOption[]>("/stores")
        .then((list) => setStores(list.filter((s) => s.active)))
        .catch(() => { });
    }
  }, [user]);

  const unreadCount = notifs.filter((n) => !readIds.includes(n.id)).length;
  function markAllRead() {
    const ids = notifs.map((n) => n.id);
    setReadIds(ids);
    localStorage.setItem("fc_read_notifs", JSON.stringify(ids));
  }
  function switchStore(id: string) {
    setActiveStoreId(id);
    setActiveStore(id);
    window.location.reload();
  }

  const initials = user?.fullName
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Search automatically after the user pauses typing.
  useEffect(() => {
    const q = query.trim();

    if (q.length < 2) {
      setResults({ products: [], customers: [], sales: [] });
      setSearching(false);
      setSearchError("");
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");

      try {
        const data = await api<SearchResponse>(
          `/search?q=${encodeURIComponent(q)}`
        );

        if (!cancelled) {
          setResults(data);
          setShowResults(true);
        }
      } catch (error) {
        if (!cancelled) {
          setSearchError(
            error instanceof Error ? error.message : "Search failed."
          );
          setResults({ products: [], customers: [], sales: [] });
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // Close the search dropdown when clicking outside it.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    }
    // Close notifications when tapping or clicking outside the panel.
    useEffect(() => {
      function handleNotifOutside(event: PointerEvent) {
        if (
          notifRef.current &&
          !notifRef.current.contains(event.target as Node)
        ) {
          setNotifOpen(false);
        }
      }

      document.addEventListener("pointerdown", handleNotifOutside);

      return () => {
        document.removeEventListener("pointerdown", handleNotifOutside);
      };
    }, []);

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function selectResult(path: string) {
    setShowResults(false);
    setQuery("");
    router.push(path);
  }

  const hasResults =
    results.products.length > 0 ||
    results.customers.length > 0 ||
    results.sales.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenu}
        aria-label="Open menu"
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Global Search */}
      <div ref={searchRef} className="relative hidden w-full max-w-xl flex-1 sm:block">
        <Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />

        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setShowResults(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowResults(false);
          }}
          aria-label="Search products, customers and sales"
          aria-expanded={showResults}
          placeholder="Search products, orders, or customers..."
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />

        {query && (
          <button
            onClick={() => {
              setQuery("");
              setShowResults(false);
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {showResults && query.trim().length >= 2 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            {searching && (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                Searching...
              </p>
            )}

            {!searching && searchError && (
              <p className="px-3 py-4 text-center text-sm text-red-600">
                {searchError}
              </p>
            )}

            {!searching && !searchError && !hasResults && (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                No results found for "{query.trim()}".
              </p>
            )}

            {!searching && hasResults && (
              <>
                {results.products.length > 0 && (
                  <div className="mb-2">
                    <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Products
                    </p>
                    {results.products.map((product) => (
                      <button
                        key={product.id}
                        onClick={() =>
                          selectResult(
                            `/inventory?search=${encodeURIComponent(product.name)}`
                          )
                        }
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50"
                      >
                        <Package className="h-4 w-4 shrink-0 text-brand-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            {product.name}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {product.sku || product.barcode || "Product"}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.customers.length > 0 && (
                  <div className="mb-2">
                    <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Customers
                    </p>
                    {results.customers.map((customer) => (
                      <button
                        key={customer.id}
                        onClick={() =>
                          selectResult(
                            `/customers?search=${encodeURIComponent(customer.fullName)}`
                          )
                        }
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50"
                      >
                        <Users className="h-4 w-4 shrink-0 text-brand-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            {customer.fullName}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {customer.phone || customer.email || "Customer"}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.sales.length > 0 && (
                  <div>
                    <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Sales
                    </p>
                    {results.sales.map((sale) => (
                      <button
                        key={sale.id}
                        onClick={() =>
                          selectResult(`/pos?saleId=${encodeURIComponent(sale.id)}`)
                        }
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50"
                      >
                        <Receipt className="h-4 w-4 shrink-0 text-brand-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            {sale.receiptNo || "Sale"} · {naira(sale.total)}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {sale.customer?.fullName || "Walk-in customer"}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 sm:hidden" />

      <div className="ml-auto flex shrink-0 items-center gap-3">
        {!user?.storeId && stores.length > 1 && (
          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex">
            <StoreIcon className="h-4 w-4 shrink-0 text-slate-500" />
            <select
              aria-label="Active branch"
              value={activeStore}
              onChange={(e) => switchStore(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="">Main Store</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 grid h-4 min-w-[1rem] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-900">Notifications</span>
                  {notifs.length > 0 && (
                    <button onClick={markAllRead} className="text-xs font-medium text-brand-600 hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifs.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-slate-500">All caught up! No alerts.</p>
                  ) : (
                    notifs.map((n) => {
                      const unread = !readIds.includes(n.id);
                      return (
                        <Link
                          key={n.id}
                          href={n.href}
                          onClick={() => setNotifOpen(false)}
                          className={cn("block px-4 py-3 hover:bg-slate-50", unread && "bg-blue-50/40")}
                        >
                          <div className="flex items-center gap-2">
                            <span className={cn("h-2 w-2 shrink-0 rounded-full", n.severity === "red" ? "bg-red-500" : n.severity === "amber" ? "bg-amber-500" : "bg-blue-500")} />
                            <p className="truncate text-sm font-medium text-slate-900">{n.title}</p>
                          </div>
                          <p className="mt-0.5 pl-4 text-xs text-slate-500">{n.detail}</p>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-slate-100"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">
              {initials}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-semibold text-slate-900">
                {user?.fullName}
              </span>
              <span className="block text-xs capitalize text-slate-500">
                {user?.role.replace("_", " ").toLowerCase()}
              </span>
            </span>
          </button>

          {open && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setOpen(false)}
              />
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="px-3 py-2 text-xs text-slate-500">
                  {user?.business.name}
                  <br />
                  {user?.email}
                </div>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
