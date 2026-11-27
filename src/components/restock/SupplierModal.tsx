"use client";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { SupplierRow } from "@/lib/restock";

const empty = { name: "", phone: "", email: "", address: "" };

export function SupplierModal({ open, supplier, onClose, onSaved }: {
  open: boolean; supplier: SupplierRow | null; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    setError("");
    setF(supplier ? { name: supplier.name, phone: supplier.phone ?? "", email: supplier.email ?? "", address: supplier.address ?? "" } : empty);
  }, [open, supplier]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      await api(supplier ? `/suppliers/${supplier.id}` : "/suppliers", { method: supplier ? "PATCH" : "POST", body: JSON.stringify(f) });
      onSaved();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={supplier ? "Edit Supplier" : "Add Supplier"}
      footer={<>
        <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="supplier-form" loading={saving}>{supplier ? "Save Changes" : "Add Supplier"}</Button>
      </>}>
      <form id="supplier-form" onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Supplier Name" required><Input required value={f.name} onChange={set("name")} placeholder="e.g. Mega Suppliers" /></Field>
        <Field label="Phone"><Input type="tel" value={f.phone} onChange={set("phone")} placeholder="0803 000 0000" /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} placeholder="sales@supplier.com" /></Field>
        <Field label="Address"><Input value={f.address} onChange={set("address")} placeholder="Street, city" /></Field>
      </form>
    </Modal>
  );
}
