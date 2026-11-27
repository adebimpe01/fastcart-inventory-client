"use client";
import { useEffect, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { PermissionEditor } from "./PermissionEditor";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";
import { ACTION_LABELS, ASSIGNABLE_ROLES, Catalogue, EMPLOYEE_STATUS, EmployeeDetail, EmployeeStatus, ROLE_META, StoreOption, fmtDateTime, initials, sameSet } from "@/lib/team";

export function EmployeePanel({ id, onClose, onChanged, notify }: { id: string; onClose: () => void; onChanged: () => void; notify: (m: string) => void }) {
  const { user } = useAuth();
  const [emp, setEmp] = useState<EmployeeDetail | null>(null);
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [role, setRole] = useState("");
  const [storeId, setStoreId] = useState("");
  const [status, setStatus] = useState<EmployeeStatus>("ACTIVE");
  const [perms, setPerms] = useState<string[]>([]);
  const [tab, setTab] = useState<"permissions" | "activity">("permissions");
  const [saving, setSaving] = useState(false);

  const hydrate = (e: EmployeeDetail) => { setEmp(e); setRole(e.role); setStoreId(e.store?.id ?? ""); setStatus(e.status); setPerms(e.permissions); };

  useEffect(() => {
    Promise.all([api<EmployeeDetail>(`/employees/${id}`), api<Catalogue>("/employees/permissions/catalogue"), api<StoreOption[]>("/stores")])
      .then(([e, c, s]) => { hydrate(e); setCat(c); setStores(s); })
      .catch((e) => notify(e.message));
  }, [id, notify]);

  if (!emp || !cat || !user) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onClick={onClose}>
        <aside className="grid h-full w-full place-items-center bg-white text-sm text-slate-500 sm:max-w-lg">Loading…</aside>
      </div>
    );
  }

  const isOwnerUser = user.role === "OWNER";
  const readOnly = emp.role === "OWNER" || emp.id === user.id || (emp.role === "ADMIN" && !isOwnerUser);
  const allowed = (p: string) => isOwnerUser || user.permissions.includes(p);
  const roles = ASSIGNABLE_ROLES.filter((r) => r !== "ADMIN" || isOwnerUser);
  const roleChanged = role !== emp.role;
  const dirty = roleChanged || storeId !== (emp.store?.id ?? "") || status !== emp.status || !sameSet(perms, emp.permissions);
  const customized = !sameSet(perms, cat.roleDefaults[role] ?? []);

  const pickRole = (r: string) => { setRole(r); setPerms(cat.roleDefaults[r] ?? []); }; // new role => start from its defaults

  async function save() {
    setSaving(true);
    try {
      await api(`/employees/${id}`, { method: "PATCH", body: JSON.stringify({
        role, status, ...(storeId && { storeId }), permissions: perms,
      }) });
      notify("Employee updated");
      const fresh = await api<EmployeeDetail>(`/employees/${id}`);
      hydrate(fresh); onChanged();
    } catch (e: any) { notify(e.message); } finally { setSaving(false); }
  }

  const st = EMPLOYEE_STATUS[emp.status];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full flex-col bg-white shadow-xl sm:max-w-lg">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-semibold text-white">{initials(emp.fullName)}</span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-slate-900">{emp.fullName}</h2>
              <p className="truncate text-sm text-slate-500">{emp.email}{emp.phone ? ` · ${emp.phone}` : ""}</p>
              <div className="mt-2 flex gap-2"><Badge tone={ROLE_META[emp.role]?.tone}>{ROLE_META[emp.role]?.label ?? emp.role}</Badge><Badge tone={st.tone}>{st.label}</Badge></div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {readOnly && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              {emp.role === "OWNER" ? "The business owner has full access and can't be changed." : emp.id === user.id ? "You can't change your own access." : "Only the owner can manage admins."}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Role"><Select disabled={readOnly} value={role} onChange={(e) => pickRole(e.target.value)}>
              {emp.role === "OWNER" && <option value="OWNER">Owner</option>}
              {roles.map((r) => <option key={r} value={r}>{ROLE_META[r].label}</option>)}
            </Select></Field>
            <Field label="Store"><Select disabled={readOnly} value={storeId} onChange={(e) => setStoreId(e.target.value)}>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select></Field>
            <Field label="Status"><Select disabled={readOnly} value={status} onChange={(e) => setStatus(e.target.value as EmployeeStatus)}>
              <option value="ACTIVE">Active</option><option value="ON_LEAVE">On Leave</option><option value="SUSPENDED">Suspended</option>
            </Select></Field>
          </div>
          {status === "SUSPENDED" && emp.status !== "SUSPENDED" && <p className="text-xs text-red-600">Suspending signs this person out immediately and blocks login.</p>}

          <div className="flex gap-1 border-b border-slate-200">
            {(["permissions", "activity"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn("border-b-2 px-4 py-2.5 text-sm font-medium capitalize", tab === t ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500")}>{t}</button>
            ))}
          </div>

          {tab === "permissions" ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", customized ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600")}>
                  {customized ? "Custom permissions" : `${ROLE_META[role]?.label ?? role} defaults`}
                </span>
                {!readOnly && customized && (
                  <button onClick={() => setPerms(cat.roleDefaults[role] ?? [])} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"><RotateCcw className="h-3.5 w-3.5" /> Reset to role defaults</button>
                )}
              </div>
              <PermissionEditor groups={cat.groups} value={perms} onChange={setPerms} allowed={allowed} disabled={readOnly} />
              {!isOwnerUser && !readOnly && <p className="text-xs text-slate-500">Greyed-out switches are permissions you don't have yourself, so you can't grant them.</p>}
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">Last login: <b className="text-slate-800">{emp.lastLoginAt ? fmtDateTime(emp.lastLoginAt) : "Never"}</b> · Joined {fmtDateTime(emp.createdAt)}</p>
              {emp.activity.length === 0 ? <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No activity recorded yet.</p> : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {emp.activity.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span>{ACTION_LABELS[a.action] ?? a.action}</span><span className="shrink-0 text-xs text-slate-400">{fmtDateTime(a.createdAt)}</span></li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {!readOnly && (
          <div className="flex justify-end gap-2 border-t border-slate-100 p-5">
            <Button variant="secondary" disabled={!dirty} onClick={() => hydrate(emp)}>Discard</Button>
            <Button disabled={!dirty} loading={saving} onClick={save}>Save Changes</Button>
          </div>
        )}
      </aside>
    </div>
  );
}
