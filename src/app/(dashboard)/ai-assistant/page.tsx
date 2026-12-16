"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  User as UserIcon,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { cn, naira } from "@/lib/format";

interface InsightItem {
  id: string;
  category: "inventory" | "expiry" | "restock" | "sales" | "financial";
  severity: "critical" | "warning" | "info" | "positive";
  title: string;
  summary: string;
  href: string;
  actionLabel: string;
}

interface InsightsResponse {
  success: boolean;
  provider: "gemini" | "openai" | "builtin";
  business: { id: string; name: string; type: string };
  store: { id: string; name: string };
  permissions: { viewSales: boolean; viewFinancials: boolean };
  insights: InsightItem[];
  metrics: {
    totalProducts: number;
    outOfStock: number;
    lowStock: number;
    expired: number;
    expiringSoon: number;
    pendingOrders: number;
    orders7d: number | null;
    revenue30d: number | null;
    margin30d: number | null;
  };
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const PROVIDER_LABEL: Record<InsightsResponse["provider"], string> = {
  gemini: "Gemini AI",
  openai: "OpenAI",
  builtin: "Smart Analytics",
};

const SEVERITY_STYLE: Record<
  InsightItem["severity"],
  { border: string; badge: "red" | "amber" | "blue" | "green"; label: string }
> = {
  critical: { border: "border-red-200 bg-red-50/40", badge: "red", label: "Urgent" },
  warning: { border: "border-amber-200 bg-amber-50/40", badge: "amber", label: "Attention" },
  info: { border: "border-blue-200 bg-blue-50/40", badge: "blue", label: "Info" },
  positive: { border: "border-emerald-200 bg-emerald-50/40", badge: "green", label: "Healthy" },
};

export default function AiAssistantPage() {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<InsightsResponse>("/ai/insights");
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load AI insights.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const prompts = [
    "Which items need restocking urgently?",
    "What products are expiring soon?",
    ...(data?.permissions.viewSales ? ["How are sales and top products performing?"] : []),
    ...(data?.permissions.viewFinancials ? ["What is our profit margin and stock value?"] : []),
  ];

  async function sendMessage(text?: string) {
    const q = (text ?? input).trim();
    if (!q || sending) return;

    setChatError("");
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: q };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!text) setInput("");
    setSending(true);

    try {
      const res = await api<{ reply: string; provider: InsightsResponse["provider"] }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: q,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: res.reply },
      ]);
    } catch (e) {
      setChatError(e instanceof Error ? e.message : "Could not get a response.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        subtitle={
          data
            ? `Live insights & Q&A for ${data.business.name} · ${data.store.name}`
            : "Smart inventory, restock, and business insights"
        }
        actions={
          <div className="flex items-center gap-2">
            {data && (
              <Badge tone={data.provider === "builtin" ? "blue" : "purple"}>
                {PROVIDER_LABEL[data.provider]}
              </Badge>
            )}
            <Button variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          </div>
        }
      />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={load}>
            Retry
          </Button>
        </div>
      )}

      {loading && !data ? (
        <p className="py-12 text-center text-sm text-slate-500">Analyzing store data…</p>
      ) : data ? (
        <>
          {/* Quick Snapshot Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <p className="text-xs font-medium text-slate-500">Out of Stock</p>
              <p className={cn("mt-1 text-2xl font-semibold", data.metrics.outOfStock > 0 ? "text-red-600" : "text-slate-900")}>
                {data.metrics.outOfStock}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <p className="text-xs font-medium text-slate-500">Low Stock</p>
              <p className={cn("mt-1 text-2xl font-semibold", data.metrics.lowStock > 0 ? "text-amber-600" : "text-slate-900")}>
                {data.metrics.lowStock}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <p className="text-xs font-medium text-slate-500">Expired</p>
              <p className={cn("mt-1 text-2xl font-semibold", data.metrics.expired > 0 ? "text-red-600" : "text-slate-900")}>
                {data.metrics.expired}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <p className="text-xs font-medium text-slate-500">Expiring (30d)</p>
              <p className={cn("mt-1 text-2xl font-semibold", data.metrics.expiringSoon > 0 ? "text-amber-600" : "text-slate-900")}>
                {data.metrics.expiringSoon}
              </p>
            </div>
            {data.metrics.orders7d !== null && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                <p className="text-xs font-medium text-slate-500">Orders (7d)</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{data.metrics.orders7d}</p>
              </div>
            )}
            {data.metrics.revenue30d !== null && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                <p className="text-xs font-medium text-slate-500">Revenue (30d)</p>
                <p className="mt-1 text-2xl font-semibold text-emerald-600">{naira(data.metrics.revenue30d)}</p>
              </div>
            )}
          </div>

          {/* Main Grid: Insights + Chat */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Insights Column */}
            <section className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-brand-600" />
                  Actionable Insights
                </h2>
                <span className="text-xs text-slate-500">{data.insights.length} item{data.insights.length === 1 ? "" : "s"}</span>
              </div>

              <div className="space-y-3">
                {data.insights.map((item) => {
                  const style = SEVERITY_STYLE[item.severity];
                  const Icon =
                    item.category === "expiry"
                      ? Clock
                      : item.category === "sales" || item.category === "financial"
                        ? TrendingUp
                        : item.severity === "positive"
                          ? CheckCircle2
                          : AlertTriangle;

                  return (
                    <div
                      key={item.id}
                      className={cn("rounded-xl border p-4 shadow-card transition", style.border)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 shrink-0 text-slate-700" />
                          <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                        </div>
                        <Badge tone={style.badge}>{style.label}</Badge>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                      <Link
                        href={item.href}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                      >
                        {item.actionLabel} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Chat Column */}
            <section className="flex h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Bot className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Ask FastCart AI</h2>
                    <p className="text-xs text-slate-500">
                      Grounded in live {data.store.name} inventory{data.permissions.viewSales ? " & sales" : ""} data
                    </p>
                  </div>
                </div>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setMessages([]); setChatError(""); }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      How can I help with {data.store.name} today?
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-500">
                      Ask about stock levels, restock priorities, expiring items
                      {data.permissions.viewSales ? ", or sales performance" : ""}.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {prompts.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => sendMessage(p)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={cn(
                          "flex items-start gap-2.5",
                          m.role === "user" ? "flex-row-reverse" : "flex-row"
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                            m.role === "user"
                              ? "bg-brand-600 text-white"
                              : "bg-slate-100 text-brand-600"
                          )}
                        >
                          {m.role === "user" ? (
                            <UserIcon className="h-3.5 w-3.5" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div
                          className={cn(
                            "max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                            m.role === "user"
                              ? "bg-brand-600 text-white"
                              : "border border-slate-200 bg-slate-50 text-slate-800"
                          )}
                        >
                          {m.role === "assistant"
                            ? m.content.replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*/g, "")
                            : m.content}
                        </div>
                      </div>
                    ))}
                    {sending && (
                      <div className="flex items-start gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-brand-600">
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                          Thinking…
                        </div>
                      </div>
                    )}
                    <div ref={endRef} />
                  </>
                )}
              </div>

              {chatError && (
                <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
                  {chatError}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about low stock, expiring items, or store insights…"
                  aria-label="Ask FastCart AI"
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <Button type="submit" disabled={!input.trim() || sending} loading={sending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
