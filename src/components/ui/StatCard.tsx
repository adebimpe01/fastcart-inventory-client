import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/format";

const tones = {
  blue: "bg-blue-50 text-blue-600", green: "bg-emerald-50 text-emerald-600",
  purple: "bg-purple-50 text-purple-600", amber: "bg-amber-50 text-amber-600", red: "bg-red-50 text-red-600",
};

export function StatCard({ label, value, icon: Icon, tone = "blue", delta }: {
  label: string; value: string; icon: LucideIcon; tone?: keyof typeof tones; delta?: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between">
        <span className={cn("grid h-10 w-10 place-items-center rounded-lg", tones[tone])}><Icon className="h-5 w-5" /></span>
        {delta !== undefined && (
          <span className={cn("inline-flex items-center gap-1 text-xs font-medium", delta >= 0 ? "text-emerald-600" : "text-red-600")}>
            {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-0.5 text-sm text-slate-500">{label}</p>
    </div>
  );
}
