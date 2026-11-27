"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { ROLE_META } from "@/lib/team";

interface Invite { email: string; fullName: string | null; role: string; business: string }

function Inner() {
  const token = useSearchParams().get("token");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [fatal, setFatal] = useState("");
  const [f, setF] = useState({ fullName: "", phone: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) return setFatal("This invitation link is incomplete.");
    api<Invite>(`/invitations/${token}`)
      .then((i) => { setInvite(i); setF((s) => ({ ...s, fullName: i.fullName ?? "" })); })
      .catch((e) => setFatal(e.message));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await api(`/invitations/${token}/accept`, { method: "POST", body: JSON.stringify({ ...f, phone: f.phone || undefined }) });
      setDone(true);
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  }

  if (fatal) return <AuthLayout><div className="text-center"><h1 className="text-2xl font-bold text-slate-900">Invitation unavailable</h1><p className="mt-2 text-slate-500">{fatal} Ask your admin to send a new one.</p></div></AuthLayout>;
  if (done) return (
    <AuthLayout><div className="text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><h1 className="mt-4 text-2xl font-bold text-slate-900">You're all set!</h1>
      <p className="mt-2 text-slate-500">Your account has been created.</p>
      <Link href="/login" className="mt-6 inline-block rounded-lg bg-brand-600 px-6 py-3 font-medium text-white">Sign in</Link>
    </div></AuthLayout>
  );
  if (!invite) return <AuthLayout><p className="text-center text-slate-500">Loading invitation…</p></AuthLayout>;

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold text-slate-900">Join {invite.business}</h1>
      <p className="mt-1 text-sm text-slate-500">You've been invited as <b>{ROLE_META[invite.role]?.label ?? invite.role}</b>. Set up your account to get started.</p>
      <form onSubmit={submit} autoComplete="on" className="mt-6 space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Email Address"><Input value={invite.email} disabled readOnly /></Field>
        <Field label="Full Name" required><Input name="name" autoComplete="name" required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="Phone Number"><Input name="tel" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Create Password" required>
          <div className="relative">
            <Input name="password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
          </div>
        </Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Create My Account</Button>
      </form>
    </AuthLayout>
  );
}
export default function AcceptInvitePage() { return <Suspense><Inner /></Suspense>; }
