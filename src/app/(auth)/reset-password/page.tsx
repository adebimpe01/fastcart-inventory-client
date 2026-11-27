"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";

function Inner() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== again) return setError("The two passwords don't match");
    setLoading(true);
    try { await api("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) }); setDone(true); }
    catch (err: any) { setError(err.message); } finally { setLoading(false); }
  }

  if (!token)
    return <AuthLayout><div className="text-center"><h1 className="text-2xl font-bold text-slate-900">Link incomplete</h1><p className="mt-2 text-slate-500">This reset link is missing its code. Please request a new one.</p><Link href="/forgot-password" className="mt-6 inline-block font-medium text-brand-600 hover:underline">Request a new link</Link></div></AuthLayout>;

  if (done)
    return (
      <AuthLayout><div className="text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Password updated</h1>
        <p className="mt-2 text-slate-500">You can now sign in with your new password.</p>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-brand-600 px-6 py-3 font-medium text-white">Sign in</Link>
      </div></AuthLayout>
    );

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold text-slate-900">Choose a new password</h1>
      <p className="mt-2 text-slate-500">Use at least 8 characters.</p>
      <form onSubmit={submit} autoComplete="on" className="mt-8 space-y-5">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error} {/expired|invalid/i.test(error) && <Link href="/forgot-password" className="font-medium underline">Request a new link</Link>}</div>}
        <Field label="New Password" required>
          <div className="relative">
            <Input name="password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
          </div>
        </Field>
        <Field label="Confirm New Password" required><Input name="confirm" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} /></Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Update password</Button>
      </form>
    </AuthLayout>
  );
}
export default function ResetPasswordPage() { return <Suspense><Inner /></Suspense>; }
