"use client";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { ManagerOption, StoreRow } from "@/lib/stores";
import { ROLE_META } from "@/lib/team";

export function StoreModal({ open, store, onClose, onSaved }: { open: boolean; store: StoreRow | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: "", location: "", managerId: "" });
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setF({ name: store?.name ?? "", location: store?.location ?? "", managerId: store?.manager?.id ?? "" });
    api<ManagerOption[]>("/stores/managers").then(setManagers).catch(() => {});
  }, [open, store]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      await api(store ? `/stores/${store.id}` : "/stores", { method: store ? "PATCH" : "POST",
        body: JSON.stringify({ name: f.name, location: f.location || null, managerId: f.managerId || null }) });
      onSaved();
    } catch (err: any) { setError(err.message); } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={store ? "Edit Store" : "Add Store"}
      footer={<><Button variant="secondary" type="button" onClick={onClose}>Cancel</Button><Button type="submit" form="store-form" loading={saving}>{store ? "Save Changes" : "Add Store"}</Button></>}>
      <form id="store-form" onSubmit={submit} autoComplete="off" className="space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Field label="Store Name" required><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Mokola Branch" /></Field>
        <Field label="Location"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="e.g. Mokola, Ibadan" /></Field>
        <Field label="Manager">
          <Select value={f.managerId} onChange={(e) => setF({ ...f, managerId: e.target.value })}>
            <option value="">No manager yet</option>
            {managers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({ROLE_META[m.role]?.label ?? m.role})</option>)}
          </Select>
        </Field>
        <p className="text-xs text-slate-500">Managers are chosen from your owner, admins and managers. Invite more people from the Employees page.</p>
      </form>
    </Modal>
  );
}
