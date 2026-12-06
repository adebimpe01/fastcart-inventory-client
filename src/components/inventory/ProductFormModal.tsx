"use client";
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { Category, Product } from "@/lib/inventory";


const empty = { name: "", categoryId: "", newCategory: "", price: "", costPrice: "", barcode: "", sku: "", reorderLevel: "10", expiryDate: "", initialStock: "0" };

export function ProductFormModal({ open, product, onClose, onSaved }: {
  open: boolean; product: Product | null; onClose: () => void; onSaved: (p: Product) => void;
}) {
  const [f, setF] = useState(empty);
  const [cats, setCats] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const newCatInputRef = useRef<HTMLInputElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const [nameError, setNameError] = useState("");
  const [newCatError, setNewCatError] = useState("");
  const [priceError, setPriceError] = useState("");
  const editing = !!product;
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<any>) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    setError("");
    setNameError("");
    setNewCatError("");
    setPriceError("");
    setF(product ? {
      name: product.name, categoryId: product.category?.id ?? "", newCategory: "", price: String(product.price),
      costPrice: product.costPrice != null ? String(product.costPrice) : "", barcode: product.barcode ?? "",
      sku: product.sku ?? "", reorderLevel: String(product.reorderLevel),
      expiryDate: product.expiryDate ? product.expiryDate.slice(0, 10) : "", initialStock: "0",
    } : empty);
    api<Category[]>("/categories").then(setCats).catch(() => { });
  }, [open, product]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNameError("");
    setNewCatError("");
    setPriceError("");

    if (!f.name.trim()) {
      setNameError("Product name is required.");
      nameInputRef.current?.focus();
      return;
    }
    if (f.categoryId === "__new" && !f.newCategory.trim()) {
      setNewCatError("Enter a name for the new category.");
      newCatInputRef.current?.focus();
      return;
    }
    const priceNum = Number(f.price);
    if (f.price.trim() === "" || Number.isNaN(priceNum) || priceNum < 0) {
      setPriceError("Enter a valid selling price.");
      priceInputRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      let categoryId: string | null = f.categoryId || null;
      if (f.categoryId === "__new") {
        const c = await api<Category>("/categories", { method: "POST", body: JSON.stringify({ name: f.newCategory }) });
        categoryId = c.id;
      }
      const body: any = {
        name: f.name, categoryId, price: Number(f.price),
        costPrice: f.costPrice === "" ? null : Number(f.costPrice),
        barcode: f.barcode || null, sku: f.sku || null,
        reorderLevel: Number(f.reorderLevel || 0), expiryDate: f.expiryDate || null,
      };
      if (!editing) body.initialStock = Number(f.initialStock || 0);
      const saved = await api<Product>(editing ? `/products/${product!.id}` : "/products", {
        method: editing ? "PATCH" : "POST", body: JSON.stringify(body),
      });
      onSaved(saved);
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit Product" : "Add Product"} size="lg"
      footer={<>
        <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="product-form" loading={saving}>{editing ? "Save Changes" : "Add Product"}</Button>
      </>}>
      <form id="product-form" noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{error}</div>}
        <div className="sm:col-span-2">
          <Field label="Product Name" required>
            <Input
              ref={nameInputRef}
              value={f.name}
              onChange={(e) => {
                setF((s) => ({ ...s, name: e.target.value }));
                if (e.target.value.trim()) setNameError("");
              }}
              placeholder="e.g. Indomie Noodles"
              aria-invalid={!!nameError}
              aria-describedby={nameError ? "product-name-error" : undefined}
            />
            {nameError && (
              <p id="product-name-error" className="mt-1 text-sm text-red-600">
                {nameError}
              </p>
            )}
          </Field>
        </div>
        <div className="space-y-2">
          <Field label="Category">
            <Select value={f.categoryId} onChange={set("categoryId")}>
              <option value="">No category</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="__new">+ New category…</option>
            </Select>
          </Field>
          {f.categoryId === "__new" && (
            <Field label="New Category Name" required error={newCatError}>
              <Input
                ref={newCatInputRef}
                autoFocus
                value={f.newCategory}
                onChange={(e) => {
                  setF((s) => ({ ...s, newCategory: e.target.value }));
                  if (e.target.value.trim()) setNewCatError("");
                }}
                placeholder="New category name"
                aria-label="New Category Name"
                aria-invalid={!!newCatError}
              />
            </Field>
          )}
        </div>
        <Field label="Barcode">
          {/* A USB scanner types the code here and presses Enter, so Enter must not submit the form. */}
          <Input name="barcode" value={f.barcode} onChange={set("barcode")} placeholder="Scan or type barcode"
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
        </Field>
        <Field label="Selling Price (₦)" required error={priceError}>
          <Input
            ref={priceInputRef}
            type="number"
            min="0"
            step="any"
            value={f.price}
            onChange={(e) => {
              setF((s) => ({ ...s, price: e.target.value }));
              if (e.target.value.trim() !== "" && Number(e.target.value) >= 0) setPriceError("");
            }}
            aria-invalid={!!priceError}
          />
        </Field>
        <Field label="Cost Price (₦)"><Input type="number" min="0" step="any" value={f.costPrice} onChange={set("costPrice")} /></Field>
        {!editing && <Field label="Opening Stock"><Input type="number" min="0" value={f.initialStock} onChange={set("initialStock")} /></Field>}
        <Field label="Low-stock Alert Level"><Input type="number" min="0" value={f.reorderLevel} onChange={set("reorderLevel")} /></Field>
        <Field label="Expiry Date"><Input type="date" value={f.expiryDate} onChange={set("expiryDate")} /></Field>
        <Field label="SKU (optional)"><Input value={f.sku} onChange={set("sku")} /></Field>
      </form>
    </Modal>
  );
}
