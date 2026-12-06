"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, BarChart3, Box, CheckCircle2, Circle, Package, ShoppingCart, Store, Truck, UserPlus, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { naira } from "@/lib/format";
import { can } from "@/lib/inventory";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";
import { fmtDateTime } from "@/lib/team";

interface Dash {
  restricted: boolean; range?: "7d" | "30d";
  setup: null | { products: boolean; suppliers: boolean; team: boolean; sale: boolean };
  stats?: { revenue: number; revenueDelta: number | null; products: number; customers: number; lowStock: number };
  daily?: { date: string; amount: number }[];
  alerts?: { id: string; name: string; quantity: number; status: "out" | "low" }[];
  activities?: { id: string; text: string; at: string }[];
  topProducts?: { id: string; name: string; qty: number; pct: number }[];
  storeSummary?: { stores: number; revenue: number };
}

const ACTIONS = [
  { label: "Add Product", href: "/inventory", icon: Box, perm: "inventory.update", cls: "bg-blue-50 text-blue-600" },
  { label: "New Sale", href: "/pos", icon: ShoppingCart, perm: "sales.create", cls: "bg-emerald-50 text-emerald-600" },
  { label: "Create Purchase Order", href: "/restock", icon: Truck, perm: "purchaseOrders.create", cls: "bg-purple-50 text-purple-600" },
  { label: "Add Customer", href: "/customers", icon: UserPlus, perm: "customers.register", cls: "bg-amber-50 text-amber-600" },
  { label: "View Reports", href: "/reports", icon: BarChart3, perm: "reports.view", cls: "bg-teal-50 text-teal-600" },
  { label: "Manage Stores", href: "/stores", icon: Store, perm: "stores.manage", cls: "bg-indigo-50 text-indigo-600" },
];

const Card = ({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-card ${className ?? ""}`}>
    <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-slate-900">{title}</h2>{action}</div>{children}
  </section>
);
const Empty = ({ text }: { text: string }) => <p className="py-6 text-center text-sm text-slate-500">{text}</p>;

export default function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [d, setD] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const [setupDismissed, setSetupDismissed] = useState(false);

  useEffect(() => { setSetupDismissed(localStorage.getItem("fc_hide_setup") === "1"); }, []);

  useEffect(() => { api<Dash>(`/dashboard?range=${range}`).then((r) => { setD(r); setError(""); }).catch((e) => setError(e.message)); }, [range]);

  const first = user?.fullName.split(" ")[0];
  const actions = ACTIONS.filter((a) => can(user, a.perm));
  const label = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-NG", range === "7d" ? { weekday: "short" } : { day: "numeric", month: "short" });

  const steps = d?.setup ? [
    { done: d.setup.products, text: "Add your products", href: "/inventory" },
    { done: d.setup.suppliers, text: "Add a supplier", href: "/restock" },
    { done: d.setup.team, text: "Invite your team", href: "/employees" },
    { done: d.setup.sale, text: "Make your first sale", href: "/pos" },
  ] : [];
  const completedSteps = steps.filter((s) => s.done).length;
  const remainingSteps = steps.filter((s) => !s.done);
  const progress = steps.length
    ? Math.round((completedSteps / steps.length) * 100)
    : 0;

  const showSetup = remainingSteps.length > 0 && !setupDismissed;
  const dismissSetup = () => { localStorage.setItem("fc_hide_setup", "1"); setSetupDismissed(true); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back, {first}! 👋</h1>
          <p className="mt-1 text-sm text-slate-500">Here’s what’s happening in your business today.</p>
        </div>
        {d && !d.restricted && <div className="w-44"><Select value={range} onChange={(e) => setRange(e.target.value as "7d" | "30d")} aria-label="Range"><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></Select></div>}
      </div>

      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {showSetup && (
        <Card title="Get started with FastCart" action={<button type="button" onClick={dismissSetup} className="text-xs font-medium text-slate-400 hover:text-slate-600">Dismiss</button>}>
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">Setup progress</span>
              <span className="text-slate-500">
                {completedSteps} of {steps.length} completed ({progress}%)
              </span>
            </div>

            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Setup progress"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {remainingSteps.map((s) => (
              <li key={s.text}>
                <Link
                  href={s.href}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                  <span>{s.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {d && !d.restricted && d.stats && (<>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard label="Total Sales" value={naira(d.stats.revenue)} icon={ShoppingCart} tone="blue" delta={d.stats.revenueDelta ?? undefined} />
          <StatCard label="Total Products" value={d.stats.products.toLocaleString()} icon={Package} tone="green" />
          <StatCard label="Total Customers" value={d.stats.customers.toLocaleString()} icon={Users} tone="purple" />
          <StatCard label="Low Stock Items" value={d.stats.lowStock.toLocaleString()} icon={AlertTriangle} tone="amber" />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Sales Overview" className="lg:col-span-2" action={can(user, "reports.view") ? <Link href="/reports" className="text-sm font-medium text-brand-600 hover:underline">View Report →</Link> : undefined}>
            {d.stats.revenue === 0 ? <Empty text="No sales in this period yet. Your sales chart appears here after your first sale." /> : (
              <div className="h-60"><ResponsiveContainer width="100%" height="100%">
                <AreaChart data={d.daily}>
                  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.25} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={label} tickLine={false} axisLine={false} fontSize={12} minTickGap={20} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={46} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                  <Tooltip labelFormatter={(l) => label(String(l))} formatter={(v) => [naira(Number(v ?? 0)), "Sales"]} />
                  <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2.5} fill="url(#g)" />
                </AreaChart></ResponsiveContainer></div>)}
          </Card>

          <Card title="Stock Alerts" action={can(user, "inventory.view") ? <Link href="/inventory" className="text-sm font-medium text-brand-600 hover:underline">View All →</Link> : undefined}>
            {d.alerts && d.alerts.length > 0 ? (
              <ul className="space-y-4">{d.alerts.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{a.name}</p><p className="text-xs text-slate-500">{a.quantity <= 0 ? "Restock immediately" : `Only ${a.quantity} left in stock`}</p></div>
                  <Badge tone={a.status === "out" ? "red" : "amber"}>{a.status === "out" ? "Out of Stock" : "Low Stock"}</Badge>
                </li>))}</ul>
            ) : <Empty text="Everything is well stocked. 🎉" />}
          </Card>
        </div>
      </>)}

      {actions.length > 0 && (
        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {actions.map((q) => (
              <Link key={q.label} href={q.href} className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center text-sm font-medium transition hover:-translate-y-0.5 hover:shadow ${q.cls}`}><q.icon className="h-6 w-6" />{q.label}</Link>
            ))}
          </div>
        </Card>
      )}

      {d && !d.restricted && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Recent Activities">
            {d.activities && d.activities.length > 0 ? (
              <ul className="space-y-4">{d.activities.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 text-sm"><span className="text-slate-700">{a.text}</span><span className="shrink-0 text-xs text-slate-400">{fmtDateTime(a.at)}</span></li>))}</ul>
            ) : <Empty text="No activity yet." />}
          </Card>
          <Card title="Top Products">
            {d.topProducts && d.topProducts.length > 0 ? (
              <ul className="space-y-4">{d.topProducts.map((t, i) => (
                <li key={t.id}><div className="flex justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium">{i + 1}. {t.name}</span><span className="shrink-0 text-slate-500">{t.qty.toLocaleString()} sold</span></div>
                  <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${t.pct}%` }} /></div></li>))}</ul>
            ) : <Empty text="No sales in this period yet." />}
          </Card>
          <Card title="Store Summary">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Active Stores</dt><dd className="font-semibold">{d.storeSummary?.stores ?? 0}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Total Revenue (all time)</dt><dd className="font-semibold">{naira(d.storeSummary?.revenue ?? 0)}</dd></div>
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
}
