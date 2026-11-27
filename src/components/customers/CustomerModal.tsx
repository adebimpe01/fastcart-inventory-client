"use client";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/api";

interface Editable { id: string; fullName: string; phone: string | null; email: string | null }
const empty = { fullName: "", phone: "", email: "" };

export function CustomerModal({ open, customer, onClose, onSaved }: { open: boolean; customer: Editable | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    setError("");
    setF(customer ? { fullName: customer.fullName, phone: customer.phone ?? "", email: customer.email ?? "" } : empty);
  }, [open, customer]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      await api(customer ? `/customers/${customer.id}` : "/customers", { method: customer ? "PATCH" : "POST", body: JSON.stringify(f) });
      onSaved();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={customer ? "Edit Customer" : "Add Customer"}
      footer={<><Button variant="secondary" type="button" onClick={onClose}>Cancel</Button><Button type="submit" form="customer-form" loading={saving}>{customer ? "Save Changes" : "Add Customer"}</Button></>}>
      <form id="customer-form" onSubmit={submit} autoComplete="off" className="space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Full Name" required><Input required value={f.fullName} onChange={set("fullName")} placeholder="e.g. Amina Yusuf" /></Field>
        <Field label="Phone"><Input type="tel" value={f.phone} onChange={set("phone")} placeholder="0803 000 0000" /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} placeholder="amina@gmail.com" /></Field>
      </form>
    </Modal>
  );
}
