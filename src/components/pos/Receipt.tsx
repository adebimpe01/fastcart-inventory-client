"use client";
import { useState } from "react";
import { Printer } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { naira } from "@/lib/format";
import { fmtDateTime } from "@/lib/team";
import { PAYMENT_LABEL, ReceiptData } from "@/lib/pos";

// Only the .receipt-print block is printed (everything else is hidden by the print rules below).
export function Receipt({ r }: { r: ReceiptData }) {
  return (
    <>
      <style>{`@media print{body *{visibility:hidden}.receipt-print,.receipt-print *{visibility:visible}.receipt-print{position:absolute;left:0;top:0;width:80mm;box-shadow:none!important;border:0!important}}`}</style>
      <div className="receipt-print mx-auto w-full max-w-[320px] rounded-lg border border-dashed border-slate-300 bg-white p-4 font-mono text-[12px] leading-5 text-slate-800">
        <div className="text-center">
          <p className="text-sm font-bold uppercase">{r.business.name}</p>
          {r.business.address && <p>{r.business.address}</p>}
          {r.business.phone && <p>Tel: {r.business.phone}</p>}
          <p className="mt-1">{r.store}</p>
        </div>
        <div className="my-2 border-t border-dashed border-slate-400" />
        {r.status === "REFUNDED" && (
          <div className="mb-2 rounded border border-red-300 bg-red-50 py-1 text-center font-bold uppercase text-red-700">
            REFUNDED{r.refundReason ? ` · ${r.refundReason}` : ""}
          </div>
        )}
        <p>Receipt: {r.receiptNo ?? "—"}</p>
        <p>{fmtDateTime(r.createdAt)}</p>
        <p>Cashier: {r.cashier}</p>
        {r.customer && <p>Customer: {r.customer}</p>}
        <div className="my-2 border-t border-dashed border-slate-400" />
        {r.items.map((i, k) => (
          <div key={k} className="mb-1">
            <p className="font-semibold">{i.name}</p>
            <div className="flex justify-between"><span>{i.quantity} × {naira(i.unitPrice)}</span><span>{naira(i.quantity * i.unitPrice)}</span></div>
          </div>
        ))}
        <div className="my-2 border-t border-dashed border-slate-400" />
        <div className="flex justify-between"><span>Subtotal</span><span>{naira(r.subtotal)}</span></div>
        {r.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{naira(r.discount)}</span></div>}
        <div className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{naira(r.total)}</span></div>
        <p className="mt-1">Paid by: {PAYMENT_LABEL[r.paymentMethod] ?? r.paymentMethod}</p>
        <div className="my-2 border-t border-dashed border-slate-400" />
        <p className="text-center">Thank you for shopping with us!</p>
      </div>
    </>
  );
}

export function ReceiptModal({ receipt, onClose, doneLabel = "New Sale" }: { receipt: ReceiptData | null; onClose: () => void; doneLabel?: string }) {
  const [printError, setPrintError] = useState("");

  function handlePrint() {
    setPrintError("");
    if (typeof window === "undefined" || typeof window.print !== "function") {
      setPrintError("Printing is not supported in this browser.");
      return;
    }
    try {
      window.print();
    } catch {
      setPrintError("Could not open print preview. Try using your browser's Print menu (Ctrl+P).");
    }
  }

  return (
    <Modal open={!!receipt} onClose={() => { setPrintError(""); onClose(); }} title="Sale complete"
      footer={<><Button variant="secondary" onClick={handlePrint}><Printer className="h-4 w-4" /> Print receipt</Button><Button onClick={() => { setPrintError(""); onClose(); }}>{doneLabel}</Button></>}>
      {printError && <div className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{printError}</div>}
      {receipt && <Receipt r={receipt} />}
    </Modal>
  );
}
