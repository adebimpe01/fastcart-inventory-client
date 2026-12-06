"use client";
import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Boxes, Download, PackageX, Percent, Receipt, TrendingUp, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { cn, naira } from "@/lib/format";
import { fmtDate } from "@/lib/inventory";

interface Summary {
  sales: { revenue: number; orders: number; avgOrder: number; discounts: number; daily: { date: string; revenue: number; orders: number }[]; byCategory: { name: string; revenue: number }[] };
  topProducts: { id: string; name: string; qty: number; revenue: number }[];
  profit: { grossSales: number; discounts: number; netRevenue: number; cogs: number; grossProfit: number; margin: number; productsMissingCost: number };
  inventory: { totalProducts: number; costValue: number; retailValue: number; low: number; out: number; expiring: { id: string; name: string; quantity: number; expiryDate: string; daysToExpiry: number }[] };
}
type Tab = "sales" | "inventory" | "profit" | "top";
const TABS: [Tab, string][] = [["sales", "Sales"], ["inventory", "Inventory"], ["profit", "Profit & Loss"], ["top", "Top Products"]];
const shortDay = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "short" });

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"><h2 className="mb-4 font-semibold text-slate-900">{title}</h2>{children}</section>
);
const Empty = ({ text }: { text: string }) => <p className="py-8 text-center text-sm text-slate-500">{text}</p>;
const Row = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) => (
  <div className={cn("flex justify-between gap-4 py-3 text-sm", strong && "font-semibold")}><span className="text-slate-600">{label}</span><span className={cn("text-slate-900", tone)}>{value}</span></div>
);

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>("sales");
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    api<Summary>(`/reports/summary?range=${range}`)
      .then((r) => { if (!cancelled) { setData(r); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message || "Unable to load reports right now. Please try again."); });
    return () => { cancelled = true; };
  }, [range, retryKey]);

  const maxCat = Math.max(1, ...(data?.sales.byCategory.map((c) => c.revenue) ?? [1]));
  const maxTop = Math.max(1, ...(data?.topProducts.map((p) => p.revenue) ?? [1]));

  function exportCsv() {
    if (!data) return;
    if (tab === "sales") {
      downloadCsv(`fastcart-sales-${range}.csv`, ["Date", "Orders", "Revenue"], data.sales.daily.map((d) => [d.date, d.orders, d.revenue]));
    } else if (tab === "inventory") {
      downloadCsv(
        "fastcart-inventory-expiring.csv",
        ["Product", "Quantity", "Expiry Date", "Days To Expiry"],
        data.inventory.expiring.map((p) => [p.name, p.quantity, p.expiryDate.slice(0, 10), p.daysToExpiry])
      );
    } else if (tab === "profit") {
      downloadCsv(
        `fastcart-profit-loss-${range}.csv`,
        ["Metric", "Amount"],
        [
          ["Gross Sales", data.profit.grossSales],
          ["Discounts", -data.profit.discounts],
          ["Net Revenue", data.profit.netRevenue],
          ["Cost of Goods Sold", -data.profit.cogs],
          ["Gross Profit", data.profit.grossProfit],
          ["Profit Margin (%)", data.profit.margin],
        ]
      );
    } else {
      downloadCsv(`fastcart-top-products-${range}.csv`, ["Rank", "Product", "Quantity Sold", "Revenue"], data.topProducts.map((p, i) => [i + 1, p.name, p.qty, p.revenue]));
    }
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="View insights and analytics"
        actions={
          <div className="flex items-center gap-2">
            {tab !== "inventory" && (
              <div className="w-40"><Select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
                <option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="month">This month</option>
              </Select></div>
            )}
            {data && (
              <Button variant="secondary" onClick={exportCsv}>
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            )}
          </div>
        } />

      {error && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setRetryKey((k) => k + 1)} className="shrink-0 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50">
            Retry
          </button>
        </div>
      )}
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map(([k, label]) => <button key={k} onClick={() => setTab(k)} className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium", tab === k ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500 hover:text-slate-800")}>{label}</button>)}
      </div>

      {!data ? (error ? null : <p className="py-10 text-center text-sm text-slate-500">Loading report…</p>) : (
        <div className="space-y-6">
          {tab === "sales" && (<>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard label="Total Sales" value={naira(data.sales.revenue)} icon={Wallet} tone="blue" />
              <StatCard label="Orders" value={data.sales.orders.toLocaleString()} icon={Receipt} tone="green" />
              <StatCard label="Average Order" value={naira(data.sales.avgOrder)} icon={TrendingUp} tone="purple" />
              <StatCard label="Discounts Given" value={naira(data.sales.discounts)} icon={Percent} tone="amber" />
            </div>
            <Card title="Sales over time">
              {data.sales.orders === 0 ? <Empty text="No sales in this period yet. Make a sale in Point of Sale and it shows up here." /> : (
                <div className="h-64"><ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.sales.daily}>
                    <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.25} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="date" tickFormatter={shortDay} tickLine={false} axisLine={false} fontSize={12} minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                    <Tooltip labelFormatter={(l) => shortDay(String(l))} formatter={(v) => [naira(Number(v ?? 0)), "Sales"]} />
                    <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fill="url(#rg)" />
                  </AreaChart></ResponsiveContainer></div>)}
            </Card>
            <Card title="Sales by category">
              {data.sales.byCategory.length === 0 ? <Empty text="Nothing sold in this period." /> : (
                <ul className="space-y-4">{data.sales.byCategory.map((c) => (
                  <li key={c.name}><div className="flex justify-between text-sm"><span className="font-medium text-slate-800">{c.name}</span><span className="text-slate-600">{naira(c.revenue)}</span></div>
                    <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(c.revenue / maxCat) * 100}%` }} /></div></li>))}</ul>)}
            </Card>
          </>)}

          {tab === "inventory" && (<>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard label="Stock Value (cost)" value={naira(data.inventory.costValue)} icon={Boxes} tone="blue" />
              <StatCard label="Stock Value (retail)" value={naira(data.inventory.retailValue)} icon={Wallet} tone="green" />
              <StatCard label="Low Stock" value={String(data.inventory.low)} icon={AlertTriangle} tone="amber" />
              <StatCard label="Out of Stock" value={String(data.inventory.out)} icon={PackageX} tone="red" />
            </div>
            <Card title="Expired or expiring within 30 days">
              {data.inventory.expiring.length === 0 ? <Empty text="Nothing is close to expiry. 🎉" /> : (
                <ul className="divide-y divide-slate-100">{data.inventory.expiring.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0"><p className="truncate font-medium text-slate-900">{p.name}</p><p className="text-xs text-slate-500">{p.quantity} in stock · {fmtDate(p.expiryDate)}</p></div>
                    <Badge tone={p.daysToExpiry < 0 ? "red" : p.daysToExpiry <= 7 ? "red" : "amber"}>{p.daysToExpiry < 0 ? `Expired ${-p.daysToExpiry}d ago` : p.daysToExpiry === 0 ? "Expires today" : `${p.daysToExpiry}d left`}</Badge>
                  </li>))}</ul>)}
            </Card>
          </>)}

          {tab === "profit" && (
            <Card title="Profit & Loss">
              <div className="max-w-xl divide-y divide-slate-100">
                <Row label="Gross sales" value={naira(data.profit.grossSales)} />
                <Row label="Discounts" value={`-${naira(data.profit.discounts)}`} />
                <Row label="Net revenue" value={naira(data.profit.netRevenue)} strong />
                <Row label="Cost of goods sold" value={`-${naira(data.profit.cogs)}`} />
                <Row label="Gross profit" value={naira(data.profit.grossProfit)} strong tone={data.profit.grossProfit >= 0 ? "text-emerald-600" : "text-red-600"} />
                <Row label="Profit margin" value={`${data.profit.margin}%`} />
              </div>
              {data.profit.productsMissingCost > 0 && (
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><b>{data.profit.productsMissingCost}</b> product{data.profit.productsMissingCost > 1 ? "s" : ""} sold in this period ha{data.profit.productsMissingCost > 1 ? "ve" : "s"} no cost price, so profit is overstated. Add cost prices in Inventory for accurate figures.</p>)}
              <p className="mt-3 text-xs text-slate-500">Cost of goods uses each product’s current cost price.</p>
            </Card>
          )}

          {tab === "top" && (
            <Card title="Top products by revenue">
              {data.topProducts.length === 0 ? <Empty text="No sales in this period." /> : (
                <ol className="space-y-4">{data.topProducts.map((p, i) => (
                  <li key={p.id}><div className="flex justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium text-slate-800">{i + 1}. {p.name}</span><span className="shrink-0 text-slate-600">{p.qty.toLocaleString()} sold · {naira(p.revenue)}</span></div>
                    <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(p.revenue / maxTop) * 100}%` }} /></div></li>))}</ol>)}
            </Card>
          )}
        </div>
      )}
    </>
  );
}
