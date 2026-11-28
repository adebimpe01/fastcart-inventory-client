"use client";
import { useEffect, useState } from "react";
import { ChevronDown, PartyPopper, Copy, Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { PermissionEditor } from "./PermissionEditor";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ASSIGNABLE_ROLES, Catalogue, ROLE_META, StoreOption, sameSet } from "@/lib/team";
import { cn } from "@/lib/format";

export function InviteModal({ open, onClose, onInvited }: { open: boolean; onClose: () => void; onInvited: () => void }) {
  const { user } = useAuth();
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [f, setF] = useState({ fullName: "", email: "", role: "CASHIER", storeId: "" });
  const [perms, setPerms] = useState<string[]>([]);
  const [custom, setCustom] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [delivery, setDelivery] = useState("sent");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const roles = ASSIGNABLE_ROLES.filter((r) => r !== "ADMIN" || user?.role === "OWNER");
  const allowed = (p: string) => user?.role === "OWNER" || !!user?.permissions.includes(p);

  useEffect(() => {
    if (!open) return;
    setError(""); setSentTo(""); setCustom(false);
    Promise.all([api<Catalogue>("/employees/permissions/catalogue"), api<StoreOption[]>("/stores")]).then(([c, s]) => {
      setCat(c); setStores(s);
      setF({ fullName: "", email: "", role: "CASHIER", storeId: s[0]?.id ?? "" });
      setPerms(c.roleDefaults.CASHIER);
    }).catch((e) => setError(e.message));
  }, [open]);

  const pickRole = (role: string) => { setF((s) => ({ ...s, role })); if (cat) setPerms(cat.roleDefaults[role] ?? []); };
  const customized = cat ? !sameSet(perms, cat.roleDefaults[f.role] ?? []) : false;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const r = await api<{ delivery: string; inviteUrl: string }>(
        "/employees/invite",
        {
          method: "POST",
          body: JSON.stringify({
            ...f,
            fullName: f.fullName || undefined,
            permissions: perms,
          }),
        }
      );

      setDelivery(r.delivery);
      setInviteUrl(r.inviteUrl);
      setCopied(false);
      setSentTo(f.email);
      onInvited();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setError("Could not copy the link. Please copy it manually.");
    }
  }
  if (sentTo)
    return (
      <Modal open={open} onClose={onClose} title="Invitation Sent" footer={<Button onClick={onClose}>Done</Button>}>
        <div className="py-4 text-center">
          <PartyPopper className="mx-auto h-12 w-12 text-brand-600" />
          <p className="mt-4 font-semibold text-slate-900">{delivery === "sent" ? "We emailed an invitation to" : "An invitation has been created for"}</p>
          <p className="text-slate-600">{sentTo}</p>
          {delivery === "sent" ? (
            <p className="mx-auto mt-4 max-w-sm rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">They have 7 days to accept. You can see it, and resend it, under Pending Invitations.</p>
          ) : delivery === "console" ? (
            <p className="mx-auto mt-4 max-w-sm rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Email isn&apos;t set up yet, so nothing was sent. Copy the <b>accept-invite link</b> from the <b>server terminal</b> and send it yourself.</p>
          ) : (
            <p className="mx-auto mt-4 max-w-sm rounded-lg bg-red-50 p-3 text-xs text-red-700">The invitation was created, but the email couldn&apos;t be sent. Open <b>Pending Invitations</b> and use Resend to try again.</p>
          )}

          {inviteUrl && (
            <div className="mx-auto mt-4 max-w-sm text-left">
              <label className="mb-2 block text-xs font-medium text-slate-700">
                Employee invitation link
              </label>

              <div className="flex gap-2">
                <input
                  readOnly
                  value={inviteUrl}
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                />

                <Button type="button" onClick={copyInviteLink}>
                  {copied ? (
                    <><Check className="mr-1 h-4 w-4" /> Copied</>
                  ) : (
                    <><Copy className="mr-1 h-4 w-4" /> Copy</>
                  )}
                </Button>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                This link expires after 7 days. Share it privately with the employee.
              </p>
            </div>
          )}
        </div>
      </Modal >
    );

  return (
    <Modal open={open} onClose={onClose} title="Invite Employee" size="lg"
      footer={<>
        <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="invite-form" loading={saving}>Send Invitation</Button>
      </>}>
      <form id="invite-form" onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name"><Input autoComplete="off" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} placeholder="Jane Smith" /></Field>
          <Field label="Email Address" required><Input autoComplete="off" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="jane@business.com" /></Field>
          <Field label="Role" required>
            <Select value={f.role} onChange={(e) => pickRole(e.target.value)}>{roles.map((r) => <option key={r} value={r}>{ROLE_META[r].label}</option>)}</Select>
          </Field>
          <Field label="Store / Branch" required>
            <Select required value={f.storeId} onChange={(e) => setF({ ...f, storeId: e.target.value })}>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
        </div>

        <div className="rounded-xl border border-slate-200">
          <button type="button" onClick={() => setCustom((c) => !c)} className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-slate-800">
            <span>Customize permissions {customized && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Custom</span>}</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", custom && "rotate-180")} />
          </button>
          {custom && cat && (
            <div className="space-y-3 border-t border-slate-100 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Starts from the {ROLE_META[f.role].label} defaults.</span>
                <button type="button" onClick={() => setPerms(cat.roleDefaults[f.role] ?? [])} className="font-medium text-brand-600 hover:underline">Use role defaults</button>
              </div>
              <PermissionEditor groups={cat.groups} value={perms} onChange={setPerms} allowed={allowed} />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
