"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Clock, Mail, PauseCircle, Plus, Search, Trash2, UserCheck, Users, Copy, Check } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Column, DataTable } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { InviteModal } from "@/components/team/InviteModal";
import { EmployeePanel } from "@/components/team/EmployeePanel";
import { api } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/format";
import { Paged } from "@/lib/inventory";
import { ASSIGNABLE_ROLES, EMPLOYEE_STATUS, Employee, Invitation, ROLE_META, StoreOption, TeamStats, initials } from "@/lib/team";
import { fmtDate } from "@/lib/inventory";

const PAGE_SIZE = 10;
const Avatar = ({ name }: { name: string }) => <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">{initials(name)}</span>;

export default function EmployeesPage() {
  const ask = useConfirm();
  const [tab, setTab] = useState<"team" | "invites">("team");
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [data, setData] = useState<Paged<Employee> | null>(null);
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState("");
  const [storeId, setStoreId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [resendLink, setResendLink] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const notify = useCallback((m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); }, []);
  const reload = () => setRefresh((n) => n + 1);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  useEffect(() => {
    api<TeamStats>("/employees/stats").then(setStats).catch((e) => setError(e.message));
    api<Invitation[]>("/employees/invitations").then(setInvites).catch(() => { });
    api<StoreOption[]>("/stores").then(setStores).catch(() => { });
  }, [refresh]);

  useEffect(() => {
    const q = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (debounced) q.set("search", debounced);
    if (role) q.set("role", role);
    if (storeId) q.set("storeId", storeId);
    if (status) q.set("status", status);
    api<Paged<Employee>>(`/employees?${q}`).then((r) => { setData(r); setError(""); }).catch((e) => setError(e.message));
  }, [page, debounced, role, storeId, status, refresh]);

  async function cancelInvite(i: Invitation) {
    if (!(await ask({ title: "Cancel this invitation?", message: `${i.email} will no longer be able to join using the link that was sent.`, confirmLabel: "Cancel invitation", cancelLabel: "Keep it", tone: "danger" }))) return;
    try { await api(`/employees/invitations/${i.id}`, { method: "DELETE" }); notify("Invitation cancelled"); reload(); } catch (e: any) { notify(e.message); }
  }

  async function resendInvite(i: Invitation) {
    try {
      const r = await api<{ delivery: string; inviteUrl: string; message: string }>(
        `/employees/invitations/${i.id}/resend`,
        { method: "POST" }
      );

      if (r.delivery === "sent") {
        setResendLink("");
        notify(`Invitation email sent to ${i.email}`);
      } else {
        setResendLink(r.inviteUrl);
        setCopiedLink(false);
        notify("Email could not be sent. You can copy the invitation link below.");
      }

      reload();
    } catch (e: any) {
      notify(e.message);
    }
  }
  const inviteActions = (i: Invitation) => (
    <div className="flex gap-1">
      <button onClick={() => resendInvite(i)} aria-label="Resend invitation" title="Resend email" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Mail className="h-4 w-4" /></button>
      <button onClick={() => cancelInvite(i)} aria-label="Cancel invitation" title="Cancel invitation" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
    </div>
  );

  const cols: Column<Employee>[] = [
    { key: "emp", header: "Employee", render: (e) => <div className="flex items-center gap-3"><Avatar name={e.fullName} /><div className="min-w-0"><p className="truncate font-medium text-slate-900">{e.fullName}</p><p className="truncate text-xs text-slate-500">{e.email}</p></div></div> },
    { key: "role", header: "Role", render: (e) => <Badge tone={ROLE_META[e.role]?.tone}>{ROLE_META[e.role]?.label ?? e.role}</Badge> },
    { key: "store", header: "Store", render: (e) => <span className="text-slate-600">{e.store?.name ?? "—"}</span> },
    { key: "status", header: "Status", render: (e) => <Badge tone={EMPLOYEE_STATUS[e.status].tone}>{EMPLOYEE_STATUS[e.status].label}</Badge> },
    { key: "joined", header: "Joined", render: (e) => <span className="text-slate-600">{fmtDate(e.createdAt)}</span> },
  ];

  const inviteCols: Column<Invitation>[] = [
    { key: "email", header: "Email", render: (i) => <div><p className="font-medium text-slate-900">{i.email}</p>{i.fullName && <p className="text-xs text-slate-500">{i.fullName}</p>}</div> },
    { key: "role", header: "Role", render: (i) => <Badge tone={ROLE_META[i.role]?.tone}>{ROLE_META[i.role]?.label ?? i.role}</Badge> },
    { key: "store", header: "Store", render: (i) => stores.find((s) => s.id === i.storeId)?.name ?? "—" },
    { key: "exp", header: "Expires", render: (i) => fmtDate(i.expiresAt) },
    { key: "act", header: "", className: "w-28", render: (i) => inviteActions(i) },
  ];

  return (
    <>
      <PageHeader title="Employees" subtitle="Manage your team members and their permissions"
        actions={<Button onClick={() => setInviteOpen(true)}><Plus className="h-4 w-4" /> Invite Employee</Button>} />

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{notice}</div>}
      {resendLink && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            Email could not be sent. Share this invitation link manually.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={resendLink}
              className="min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
            />

            <Button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(resendLink);
                  setCopiedLink(true);
                } catch {
                  notify("Could not copy the link. Please copy it manually.");
                }
              }}
            >
              {copiedLink ? (
                <><Check className="mr-1 h-4 w-4" /> Copied</>
              ) : (
                <><Copy className="mr-1 h-4 w-4" /> Copy Link</>
              )}
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setResendLink("")}
            className="mt-2 text-xs text-amber-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard label="Total Employees" value={String(stats.total)} icon={Users} tone="blue" />
          <StatCard label="Active" value={String(stats.active)} icon={UserCheck} tone="green" />
          <StatCard label="On Leave" value={String(stats.onLeave)} icon={Clock} tone="amber" />
          <StatCard label="Suspended" value={String(stats.suspended)} icon={PauseCircle} tone="red" />
        </div>
      )}

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {([["team", "Team"], ["invites", `Pending Invitations${invites.length ? ` (${invites.length})` : ""}`]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium", tab === k ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500 hover:text-slate-800")}>{label}</button>
        ))}
      </div>

      {tab === "team" ? (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_170px_170px_170px]">
            <div className="relative sm:col-span-3 lg:col-span-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role"><option value="">All Roles</option>{["OWNER", ...ASSIGNABLE_ROLES].map((r) => <option key={r} value={r}>{ROLE_META[r].label}</option>)}</Select>
            <Select value={storeId} onChange={(e) => { setStoreId(e.target.value); setPage(1); }} aria-label="Store"><option value="">All Stores</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status"><option value="">All Statuses</option><option value="ACTIVE">Active</option><option value="ON_LEAVE">On Leave</option><option value="SUSPENDED">Suspended</option></Select>
          </div>
          <DataTable columns={cols} rows={data?.items ?? []} onRowClick={(e) => setSelected(e.id)} empty="No employees match your filters."
            renderCard={(e) => (
              <div className="flex items-center gap-3">
                <Avatar name={e.fullName} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold text-slate-900">{e.fullName}</p><Badge tone={EMPLOYEE_STATUS[e.status].tone}>{EMPLOYEE_STATUS[e.status].label}</Badge></div>
                  <p className="text-sm text-slate-500">{ROLE_META[e.role]?.label ?? e.role} · {e.store?.name ?? "No store"}</p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
              </div>)} />
          {data && data.total > 0 && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />}
        </>
      ) : (
        <DataTable columns={inviteCols} rows={invites} empty="No pending invitations."
          renderCard={(i) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{i.email}</p><p className="text-sm text-slate-500">{ROLE_META[i.role]?.label ?? i.role} · expires {fmtDate(i.expiresAt)}</p></div>
              {inviteActions(i)}
            </div>)} />
      )}

      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} onInvited={reload} />
      {selected && <EmployeePanel id={selected} onClose={() => setSelected(null)} onChanged={reload} notify={notify} />}
    </>
  );
}
