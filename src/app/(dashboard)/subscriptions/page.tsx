"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Crown, FlaskConical, Store } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { api } from "@/lib/api";
import { cn, naira } from "@/lib/format";
import { fmtDate } from "@/lib/inventory";

interface Plan { key: "BASIC" | "PRO" | "ENTERPRISE"; name: string; price: number; maxStores: number | null; popular?: boolean; features: string[] }
interface Data {
  plan: Plan["key"]; planExpiresAt: string | null; storesUsed: number; testMode: boolean; onlinePayments?: boolean; plans: Plan[];
  history: { id: string; createdAt: string; from?: string; to?: string }[];
}
const ORDER = ["BASIC", "PRO", "ENTERPRISE"];
const label = (k?: string) => (k ? k.charAt(0) + k.slice(1).toLowerCase() : "");

export default function SubscriptionsPage() {
  const ask = useConfirm();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); }, []);
  const load = useCallback(() => { api<Data>("/subscriptions").then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") ?? params.get("trxref");
    if (reference) {
      api("/subscriptions/verify", { method: "POST", body: JSON.stringify({ reference }) })
        .then(() => { notify("Payment verified and plan updated!"); load(); })
        .catch((e: any) => { notify(e.message); load(); })
        .finally(() => window.history.replaceState(null, "", "/subscriptions"));
    } else {
      load();
    }
  }, [load, notify]);

  async function choose(p: Plan) {
    if (!data) return;
    const up = ORDER.indexOf(p.key) > ORDER.indexOf(data.plan);
    const ok = await ask({
      title: `${up ? "Upgrade" : "Switch"} to ${p.name}?`,
      message: data.testMode
        ? `Test mode: no payment will be taken. Your plan changes to ${p.name} (${naira(p.price)}/month) right away.`
        : `You'll be redirected to Paystack to complete payment for ${p.name} (${naira(p.price)}/month).`,
      confirmLabel: up ? "Upgrade plan" : "Switch plan", tone: "primary",
    });
    if (!ok) return;
    setBusy(p.key);
    try {
      if (data.testMode) {
        await api("/subscriptions/change", { method: "POST", body: JSON.stringify({ plan: p.key }) });
        notify(`You're now on the ${p.name} plan`);
        load();
      } else {
        const res = await api<{ authorizationUrl: string }>("/subscriptions/checkout", {
          method: "POST",
          body: JSON.stringify({ plan: p.key }),
        });
        window.location.href = res.authorizationUrl;
      }
    }
    catch (e: any) { notify(e.message); } finally { setBusy(""); }
  }

  const current = data?.plans.find((p) => p.key === data.plan);

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Choose a plan that fits your business" />
      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {!data ? (error ? null : <p className="py-10 text-center text-sm text-slate-500">Loading plans…</p>) : (
        <div className="space-y-6">
          {data.testMode ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><FlaskConical className="mt-0.5 h-5 w-5 shrink-0" /><span><b>Test mode.</b> Plan changes are free and instant while you build. Real payments get connected before you launch.</span></div>
          ) : data.onlinePayments ? null : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Online payments aren't enabled yet, so plan changes are turned off.</div>
          )}

          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-amber-500"><Crown className="h-6 w-6" /></span>
              <div><p className="text-sm text-slate-500">Current plan</p><p className="text-xl font-semibold text-slate-900">{current?.name} <span className="text-base font-normal text-slate-500">· {current ? naira(current.price) : ""}/month</span></p>
                {data.planExpiresAt && <p className="text-xs text-slate-500">Active until {fmtDate(data.planExpiresAt)}</p>}</div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700"><Store className="h-4 w-4 text-slate-400" />
              <span><b>{data.storesUsed}</b> of <b>{current?.maxStores ?? "unlimited"}</b> store{current?.maxStores === 1 ? "" : "s"} used</span></div>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            {data.plans.map((p) => {
              const isCurrent = p.key === data.plan;
              const up = ORDER.indexOf(p.key) > ORDER.indexOf(data.plan);
              return (
                <section key={p.key} className={cn("relative flex flex-col rounded-2xl border bg-white p-6 shadow-card", isCurrent ? "border-brand-600 ring-2 ring-brand-600/20" : "border-slate-200")}>
                  {p.popular && <span className="absolute -top-3 left-6"><Badge tone="blue">Most popular</Badge></span>}
                  <h2 className="text-lg font-semibold text-slate-900">{p.name}</h2>
                  <p className="mt-3"><span className="text-3xl font-bold text-slate-900">{naira(p.price)}</span><span className="text-sm text-slate-500"> /month</span></p>
                  <ul className="my-6 flex-1 space-y-3 text-sm text-slate-700">
                    {p.features.map((f) => <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-500" />{f}</li>)}
                  </ul>
                  {isCurrent ? <Button variant="secondary" disabled>Current plan</Button>
                    : <Button variant={up ? "primary" : "secondary"} disabled={!data.testMode && !data.onlinePayments} loading={busy === p.key} onClick={() => choose(p)}>{up ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}</Button>}
                </section>
              );
            })}
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-semibold text-slate-900">Billing history</h2>
            {data.history.length === 0 ? <p className="py-4 text-sm text-slate-500">No plan changes yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {data.history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="text-slate-700">Plan changed from <b>{label(h.from)}</b> to <b>{label(h.to)}</b></span>
                    <span className="shrink-0 text-xs text-slate-400">{fmtDate(h.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
