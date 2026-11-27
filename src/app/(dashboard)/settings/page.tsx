"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Eye, EyeOff, KeyRound, LogOut, User } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";
import { can, fmtDate } from "@/lib/inventory";

interface SettingsData {
  fullName: string; email: string; phone: string | null; role: string; lastLoginAt: string | null;
  business: { name: string; type: string; phone: string | null; email: string | null; address: string | null; plan: string };
}
type Tab = "business" | "profile" | "security";

const Card = ({ children }: { children: React.ReactNode }) => <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">{children}</div>;
const Msg = ({ ok, text }: { ok?: boolean; text: string }) => text ? <div className={cn("rounded-lg px-4 py-3 text-sm", ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>{text}</div> : null;

function PasswordField({ label, value, onChange, auto }: { label: string; value: string; onChange: (v: string) => void; auto: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} required>
      <div className="relative">
        <Input type={show ? "text" : "password"} autoComplete={auto} required value={value} onChange={(e) => onChange(e.target.value)} className="pr-11" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
      </div>
    </Field>
  );
}

function BusinessTab({ data, onSaved }: { data: SettingsData; onSaved: () => void }) {
  const b = data.business;
  const [f, setF] = useState({ name: b.name, type: b.type, phone: b.phone ?? "", email: b.email ?? "", address: b.address ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>({ ok: true, text: "" });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg({ ok: true, text: "" });
    try { await api("/settings/business", { method: "PATCH", body: JSON.stringify(f) }); setMsg({ ok: true, text: "Business profile saved." }); onSaved(); }
    catch (err: any) { setMsg({ ok: false, text: err.message }); } finally { setSaving(false); }
  }
  return (
    <Card>
      <h2 className="text-lg font-semibold text-slate-900">Business Profile</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">This information appears on receipts and invoices.</p>
      <form onSubmit={save} autoComplete="off" className="space-y-4">
        <Msg ok={msg.ok} text={msg.text} />
        <Field label="Business Name" required><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Business Type"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="SUPERMARKET">Supermarket</option><option value="PHARMACY">Pharmacy</option><option value="BOTH">Supermarket &amp; Pharmacy</option></Select></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Business Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        </div>
        <Field label="Address"><Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Street, city, state" /></Field>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
          <span className="text-slate-600">Current plan: <b className="capitalize text-slate-900">{b.plan.toLowerCase()}</b></span>
          <Link href="/subscriptions" className="font-medium text-brand-600 hover:underline">Manage plan</Link>
        </div>
        <Button type="submit" loading={saving}>Save Changes</Button>
      </form>
    </Card>
  );
}

function ProfileTab({ data, onSaved }: { data: SettingsData; onSaved: () => void }) {
  const [f, setF] = useState({ fullName: data.fullName, phone: data.phone ?? "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>({ ok: true, text: "" });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg({ ok: true, text: "" });
    try { await api("/settings/profile", { method: "PATCH", body: JSON.stringify(f) }); setMsg({ ok: true, text: "Profile saved. Refresh the page to see your new name in the top bar." }); onSaved(); }
    catch (err: any) { setMsg({ ok: false, text: err.message }); } finally { setSaving(false); }
  }
  return (
    <Card>
      <h2 className="text-lg font-semibold text-slate-900">My Profile</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">Your personal details.</p>
      <form onSubmit={save} autoComplete="on" className="space-y-4">
        <Msg ok={msg.ok} text={msg.text} />
        <Field label="Full Name" required><Input name="name" autoComplete="name" required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="Email"><Input value={data.email} disabled readOnly /></Field>
        <Field label="Phone"><Input name="tel" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Button type="submit" loading={saving}>Save Changes</Button>
      </form>
    </Card>
  );
}

function SecurityTab({ data }: { data: SettingsData }) {
    const ask = useConfirm();
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>({ ok: true, text: "" });
  const [saving, setSaving] = useState(false);
  async function change(e: React.FormEvent) {
    e.preventDefault(); setMsg({ ok: true, text: "" });
    if (next !== again) return setMsg({ ok: false, text: "The new passwords don't match" });
    setSaving(true);
    try { const r = await api<{ message: string }>("/settings/change-password", { method: "POST", body: JSON.stringify({ currentPassword: cur, newPassword: next }) }); setMsg({ ok: true, text: r.message }); setCur(""); setNext(""); setAgain(""); }
    catch (err: any) { setMsg({ ok: false, text: err.message }); } finally { setSaving(false); }
  }
  async function signOutOthers() {
    if (!(await ask({ title: "Sign out other devices?", message: "Every other browser or device signed in to your account will be logged out. You stay signed in here.", confirmLabel: "Sign out others", tone: "danger" }))) return;
    try { const r = await api<{ message: string }>("/settings/sign-out-others", { method: "POST" }); setMsg({ ok: true, text: r.message }); } catch (err: any) { setMsg({ ok: false, text: err.message }); }
  }
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><KeyRound className="h-5 w-5 text-slate-400" /> Change Password</h2>
        <p className="mb-5 mt-1 text-sm text-slate-500">Changing your password signs you out of all other devices.</p>
        <form onSubmit={change} className="space-y-4">
          <Msg ok={msg.ok} text={msg.text} />
          {/* hidden username helps password managers attach the new password to this account */}
          <input type="text" name="username" autoComplete="username" value={data.email} readOnly hidden />
          <PasswordField label="Current Password" value={cur} onChange={setCur} auto="current-password" />
          <PasswordField label="New Password" value={next} onChange={setNext} auto="new-password" />
          <PasswordField label="Confirm New Password" value={again} onChange={setAgain} auto="new-password" />
          <Button type="submit" loading={saving}>Update Password</Button>
        </form>
      </Card>
      <Card>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><LogOut className="h-5 w-5 text-slate-400" /> Sessions</h2>
        <p className="mb-4 mt-1 text-sm text-slate-500">Last login: {data.lastLoginAt ? fmtDate(data.lastLoginAt) : "—"}. Lost a phone or used a shared computer? End every other session.</p>
        <Button variant="secondary" onClick={signOutOthers}>Sign out other devices</Button>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = can(user, "settings.manage");
  const [tab, setTab] = useState<Tab>(isAdmin ? "business" : "profile");
  const [data, setData] = useState<SettingsData | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { api<SettingsData>("/settings").then(setData).catch((e) => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);

  const tabs: [Tab, string, any][] = [...(isAdmin ? [["business", "Business Profile", Building2] as [Tab, string, any]] : []), ["profile", "My Profile", User], ["security", "Security", KeyRound]];

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your account and preferences" />
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map(([k, label, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium", tab === k ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500 hover:text-slate-800")}><Icon className="h-4 w-4" />{label}</button>
        ))}
      </div>
      {!data ? <p className="text-sm text-slate-500">Loading…</p> : tab === "business" && isAdmin ? <BusinessTab data={data} onSaved={load} /> : tab === "profile" ? <ProfileTab data={data} onSaved={load} /> : <SecurityTab data={data} />}
    </>
  );
}
