"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const [f, setF] = useState({ fullName: "", businessName: "", email: "", password: "", businessType: "SUPERMARKET" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await api("/auth/register", { method: "POST", body: JSON.stringify(f) });
      setDone(true);
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  }

  if (done)
    return (
      <AuthLayout>
        <div className="text-center">
          <MailCheck className="mx-auto h-14 w-14 text-brand-600" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Check your email</h1>
          <p className="mt-2 text-slate-500">We sent a verification link to <b>{f.email}</b>. Verify your account, then sign in.</p>
          <Link href="/login" className="mt-6 inline-block font-medium text-brand-600 hover:underline">Go to sign in</Link>
        </div>
      </AuthLayout>
    );

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold text-slate-900">Create Your Business Account</h1>
      <p className="mt-1 text-sm text-slate-500">Start your supermarket or pharmacy with FastCart</p>

      <form onSubmit={submit} autoComplete="on" className="mt-6 space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Full Name"><Input id="name" name="name" autoComplete="name" required placeholder="Enter your full name" value={f.fullName} onChange={set("fullName")} /></Field>
        <Field label="Business Name"><Input id="organization" name="organization" autoComplete="organization" required placeholder="Enter business name" value={f.businessName} onChange={set("businessName")} /></Field>
        <Field label="Email Address"><Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@business.com" value={f.email} onChange={set("email")} /></Field>
        <Field label="Password">
          <div className="relative">
            {/* "new-password" lets Chrome / Edge suggest a strong password and offer to save it */}
            <Input id="new-password" name="password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8}
              placeholder="At least 8 characters" value={f.password} onChange={set("password")} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </Field>
        <Field label="Business Type">
          <Select value={f.businessType} onChange={set("businessType")}>
            <option value="SUPERMARKET">Supermarket</option><option value="PHARMACY">Pharmacy</option><option value="BOTH">Supermarket &amp; Pharmacy</option>
          </Select>
        </Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Create Business Account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-medium text-brand-600 hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
}
