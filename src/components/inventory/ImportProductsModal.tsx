"use client";
import { useState } from "react";
import { Download, Sparkles, Upload } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { downloadCsv, parseCsv } from "@/lib/csv";
import { naira } from "@/lib/format";

interface BulkRow {
  name: string;
  category?: string | null;
  price: number;
  costPrice?: number | null;
  barcode?: string | null;
  sku?: string | null;
  reorderLevel: number;
  initialStock: number;
}

const STARTER_CATALOG: BulkRow[] = [
  { name: "Long Grain Parboiled Rice 5kg", category: "Grains & Staples", price: 10500, costPrice: 9300, reorderLevel: 5, initialStock: 20 },
  { name: "Refined Palm Oil 1 Litre", category: "Cooking Oils", price: 3400, costPrice: 2900, reorderLevel: 8, initialStock: 24 },
  { name: "UHT Whole Milk 1 Litre", category: "Dairy & Beverages", price: 2900, costPrice: 2400, reorderLevel: 10, initialStock: 30 },
  { name: "Bottled Table Water 75cl", category: "Dairy & Beverages", price: 250, costPrice: 180, reorderLevel: 24, initialStock: 72 },
  { name: "Paracetamol 500mg (10s)", category: "Pharmacy", price: 450, costPrice: 300, reorderLevel: 15, initialStock: 50 },
  { name: "Vitamin C 1000mg (20s)", category: "Pharmacy", price: 2200, costPrice: 1700, reorderLevel: 10, initialStock: 25 },
  { name: "Laundry Detergent 900g", category: "Household", price: 1950, costPrice: 1550, reorderLevel: 10, initialStock: 30 },
  { name: "Whole Wheat Sliced Bread", category: "Bakery", price: 1600, costPrice: 1250, reorderLevel: 5, initialStock: 15 },
];

export function ImportProductsModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (msg: string) => void;
}) {
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result ?? ""));
      if (parsed.length < 2) {
        setError("The CSV file needs a header row and at least one product row.");
        setRows([]);
        return;
      }
      const headers = parsed[0].map((h) => h.toLowerCase().replace(/\s+/g, ""));
      const idx = (k: string) => headers.indexOf(k);
      const nameIdx = idx("name");
      const priceIdx = idx("price");
      if (nameIdx === -1 || priceIdx === -1) {
        setError("CSV must include 'name' and 'price' columns.");
        setRows([]);
        return;
      }
      const out: BulkRow[] = [];
      for (const r of parsed.slice(1)) {
        const name = r[nameIdx]?.trim();
        const price = Number(r[priceIdx]);
        if (!name || Number.isNaN(price) || price < 0) continue;
        const costRaw = idx("costprice") >= 0 ? r[idx("costprice")] : "";
        out.push({
          name,
          category: idx("category") >= 0 ? r[idx("category")] || null : null,
          price,
          costPrice: costRaw !== "" && !Number.isNaN(Number(costRaw)) ? Number(costRaw) : null,
          barcode: idx("barcode") >= 0 ? r[idx("barcode")] || null : null,
          sku: idx("sku") >= 0 ? r[idx("sku")] || null : null,
          reorderLevel: idx("reorderlevel") >= 0 ? Math.max(0, Number(r[idx("reorderlevel")] || 10)) : 10,
          initialStock: idx("initialstock") >= 0 ? Math.max(0, Number(r[idx("initialstock")] || 0)) : 0,
        });
      }
      if (out.length === 0) {
        setError("No valid product rows found in this CSV.");
      }
      setRows(out);
    };
    reader.readAsText(file);
  }

  async function submit(items: BulkRow[]) {
    setError("");
    setSaving(true);
    try {
      const res = await api<{ created: number; skipped: number }>("/products/bulk", {
        method: "POST",
        body: JSON.stringify({ items }),
      });
      setRows([]);
      onImported(
        `Added ${res.created} product${res.created === 1 ? "" : "s"}${res.skipped ? ` (${res.skipped} duplicate barcode${res.skipped === 1 ? "" : "s"} skipped)` : ""}.`
      );
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => { setRows([]); setError(""); onClose(); }}
      title="Import or Load Starter Products"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => { setRows([]); setError(""); onClose(); }}>Cancel</Button>
          {rows.length > 0 && (
            <Button loading={saving} onClick={() => submit(rows)}>
              <Upload className="h-4 w-4" /> Import {rows.length} product{rows.length === 1 ? "" : "s"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-slate-900">Quick-start with sample products</p>
              <p className="text-xs text-slate-600">Add 8 realistic supermarket &amp; pharmacy items with opening stock right away.</p>
            </div>
            <Button size="sm" loading={saving} onClick={() => submit(STARTER_CATALOG)}>
              <Sparkles className="h-4 w-4" /> Load Starter Catalog
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900">Upload a CSV file</p>
              <p className="text-xs text-slate-500">Columns: name, category, price, costPrice, barcode, sku, reorderLevel, initialStock</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "fastcart-products-template.csv",
                  ["name", "category", "price", "costPrice", "barcode", "sku", "reorderLevel", "initialStock"],
                  [["Example Rice 5kg", "Grains", 10500, 9200, "615110001234", "RIC-5KG", 5, 20]]
                )
              }
            >
              <Download className="h-4 w-4" /> Template
            </Button>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFile}
            aria-label="Upload products CSV file"
            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />

          {rows.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Price</th>
                    <th className="px-3 py-2">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 20).map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-medium text-slate-900">{r.name}</td>
                      <td className="px-3 py-1.5 text-slate-500">{r.category || "—"}</td>
                      <td className="px-3 py-1.5">{naira(r.price)}</td>
                      <td className="px-3 py-1.5">{r.initialStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
