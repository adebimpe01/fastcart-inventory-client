"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/format";

interface Options {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}
type Ask = (o: Options) => Promise<boolean>;

const Ctx = createContext<Ask>(async () => false);

// Usage:  const ask = useConfirm();   if (!(await ask({ title: "Delete product?", tone: "danger" }))) return;
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<Options | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback<Ask>((o) => new Promise<boolean>((resolve) => { resolver.current = resolve; setOpts(o); }), []);
  const close = useCallback((v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); }, []);

  useEffect(() => {
    if (!opts) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [opts, close]);

  const danger = opts?.tone === "danger";
  return (
    <Ctx.Provider value={ask}>
      {children}
      {opts && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onClick={() => close(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl">
            <div className="flex gap-4">
              <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", danger ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-600")}>
                {danger ? <AlertTriangle className="h-5 w-5" /> : <HelpCircle className="h-5 w-5" />}
              </span>
              <div className="min-w-0">
                <h2 id="confirm-title" className="text-lg font-semibold text-slate-900">{opts.title}</h2>
                {opts.message && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{opts.message}</p>}
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" autoFocus={danger} onClick={() => close(false)}>{opts.cancelLabel ?? "Cancel"}</Button>
              <Button variant={danger ? "danger" : "primary"} autoFocus={!danger} onClick={() => close(true)}>{opts.confirmLabel ?? "Confirm"}</Button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
