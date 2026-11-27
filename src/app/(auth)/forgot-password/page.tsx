"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try { await api("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }); setSent(true); }
    catch (err: any) { setError(err.message); } finally { setLoading(false); }
  }

  if (sent)
    return (
      <AuthLayout>
        <div className="text-center">
          <MailCheck className="mx-auto h-14 w-14 text-brand-600" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Check your email</h1>
          <p className="mt-2 text-slate-500">If <b>{email}</b> belongs to an account, we've sent a link to reset the password. It works for 1 hour.</p>
          <p className="mt-2 text-xs text-slate-400">Nothing arrived? Check your spam folder, or try again in a few minutes.</p>
          <Link href="/login" className="mt-6 inline-block font-medium text-brand-600 hover:underline">Back to sign in</Link>
        </div>
      </AuthLayout>
    );

  return (
    <AuthLayout>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
      <h1 className="text-3xl font-bold text-slate-900">Forgot password?</h1>
      <p className="mt-2 text-slate-500">Enter your email and we'll send you a link to choose a new one.</p>
      <form onSubmit={submit} autoComplete="on" className="mt-8 space-y-5">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Email Address"><Input id="email" name="email" type="email" required autoComplete="email" placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Send reset link</Button>
      </form>
    </AuthLayout>
  );
}
