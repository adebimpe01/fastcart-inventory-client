"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { AuthLayout } from "@/components/layout/AuthLayout";

function Inner() {
  const token = useSearchParams().get("token");
  const [msg, setMsg] = useState("Verifying your email…");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!token) return setMsg("Missing verification token.");
    api("/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) })
      .then(() => { setOk(true); setMsg("Email verified! You can now sign in."); })
      .catch((e) => setMsg(e.message));
  }, [token]);

  return (
    <AuthLayout>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">{msg}</h1>
        {ok && <Link href="/login" className="mt-6 inline-block rounded-lg bg-brand-600 px-6 py-3 font-medium text-white">Go to sign in</Link>}
      </div>
    </AuthLayout>
  );
}
export default function VerifyEmailPage() { return <Suspense><Inner /></Suspense>; }
