"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [info, setInfo] = useState("");

  async function resend() {
    try {
      await api("/auth/resend-verification", { method: "POST", body: JSON.stringify({ email }) });
      setError(""); setNeedsVerify(false); setInfo("Verification email sent. Check your inbox (and spam folder).");
    } catch (e: any) { setError(e.message); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setNeedsVerify(false); setLoading(true);
    try {
      await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password, remember }) });
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err.message); setNeedsVerify(err.status === 403 && /verify/i.test(err.message));
    } finally { setLoading(false); }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold text-slate-900">Welcome Back!</h1>
      <p className="mt-2 text-slate-500">Sign in to continue to your workspace</p>

      {/* name + id + autoComplete let the browser save and autofill the login */}
      <form onSubmit={submit} autoComplete="on" className="mt-8 space-y-5">
        {info && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{info}</div>}
        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            {needsVerify && <button type="button" onClick={resend} className="mt-2 block font-medium underline">Resend verification email</button>}
          </div>
        )}
        <Field label="Email Address">
          <Input id="email" name="email" type="email" required autoComplete="off"
            placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <div className="relative">
            <Input id="password" name="password" type={show ? "text" : "password"} required autoComplete="new-password"
              placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-slate-300" /> Remember me
          </label>
          <Link href="/forgot-password" className="font-medium text-brand-600 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" loading={loading} className="w-full">Sign In</Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        New business? <Link href="/register" className="font-medium text-brand-600 hover:underline">Create a business account</Link>
      </p>
    </AuthLayout>
  );
}
