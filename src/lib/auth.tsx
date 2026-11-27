"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";

export interface Me {
  id: string;
  fullName: string;
  email: string;
  role: string;
  permissions: string[];
  storeId: string | null;
  business: { id: string; name: string; plan: string; type: string };
}

const Ctx = createContext<{ user: Me | null; logout: () => Promise<void> }>({ user: null, logout: async () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Me>("/auth/me")
      .then(setUser)
      .catch(() => router.replace("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }, [router]);

  if (loading || !user)
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading FastCart…</div>;
  return <Ctx.Provider value={{ user, logout }}>{children}</Ctx.Provider>;
}
