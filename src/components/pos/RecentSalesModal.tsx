"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Printer, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Receipt } from "./Receipt";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { naira } from "@/lib/format";
import { fmtDateTime } from "@/lib/team";
import { can, Paged } from "@/lib/inventory";
import { PAYMENT_LABEL, ReceiptData, SaleRow } from "@/lib/pos";

export function RecentSalesModal({
  open,
  onClose,
  initialSaleId,
}: {
  open: boolean;
  onClose: () => void;
  initialSaleId?: string | null;
}) {
  const { user } = useAuth();
  const ask = useConfirm();
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [error, setError] = useState("");
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    setReceipt(null);
    setError("");

    api<Paged<SaleRow>>("/sales?pageSize=15")
      .then((r) => {
        if (!cancelled) setRows(r.items);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });

    if (initialSaleId) {
      api<ReceiptData>(`/sales/${encodeURIComponent(initialSaleId)}`)
        .then((r) => {
          if (!cancelled) setReceipt(r);
        })
        .catch((e) => {
          if (!cancelled) setError(e.message);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [open, initialSaleId]);

  const view = (id: string) =>
    api<ReceiptData>(`/sales/${id}`)
      .then(setReceipt)
      .catch((e) => setError(e.message));

  async function refundSale() {
    if (!receipt || receipt.status === "REFUNDED") return;
    const ok = await ask({
      title: `Refund ${receipt.receiptNo ?? "this sale"}?`,
      message: `This will mark the sale (${naira(receipt.total)}) as refunded and restore all item quantities back to store stock.`,
      confirmLabel: "Refund sale",
      tone: "danger",
    });
    if (!ok) return;
    setRefunding(true);
    setError("");
    try {
      const updated = await api<ReceiptData>(`/sales/${receipt.id}/refund`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setReceipt(updated);
      setRows((prev) =>
        prev.map((r) => (r.id === updated.id ? { ...r, status: "REFUNDED" } : r))
      );
    } catch (e: any) {
      setError(e.message);
    } finally {
      setRefunding(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={receipt ? "Receipt" : "Recent sales"}
      footer={
        receipt ? (
          <>
            <Button variant="secondary" onClick={() => setReceipt(null)}>
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
            {can(user, "sales.refund") && receipt.status !== "REFUNDED" && (
              <Button variant="danger" loading={refunding} onClick={refundSale}>
                <RotateCcw className="h-4 w-4" /> Refund
              </Button>
            )}
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
          </>
        ) : undefined
      }
    >
      {error && (
        <div className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {receipt ? (
        <Receipt r={receipt} />
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No sales yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((s) => (
            <li key={s.id}>
              <button
                onClick={() => view(s.id)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium text-slate-900">
                    <span>{s.receiptNo ?? "Sale"} · {naira(s.total)}</span>
                    {s.status === "REFUNDED" && <Badge tone="red">Refunded</Badge>}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {fmtDateTime(s.createdAt)} · {s.itemCount} item
                    {s.itemCount !== 1 ? "s" : ""} ·{" "}
                    {PAYMENT_LABEL[s.paymentMethod] ?? s.paymentMethod} ·{" "}
                    {s.cashier}
                  </p>
                </div>
                <span className="text-xs font-medium text-brand-600">
                  View
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}