import { Toggle } from "@/components/ui/Toggle";
import { PERMISSION_LABELS } from "@/lib/team";

// groups: { Sales: ["sales.create", ...] }.  allowed: permissions the current user may grant (owner = all).
export function PermissionEditor({ groups, value, onChange, allowed, disabled }: {
  groups: Record<string, string[]>; value: string[]; onChange: (v: string[]) => void;
  allowed: (p: string) => boolean; disabled?: boolean;
}) {
  const toggle = (p: string, on: boolean) => onChange(on ? [...value, p] : value.filter((x) => x !== p));
  return (
    <div className="space-y-4">
      {Object.entries(groups).map(([group, perms]) => (
        <section key={group} className="rounded-xl border border-slate-200">
          <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-sm">
            <span className="font-semibold text-slate-800">{group}</span>
            <span className="text-xs text-slate-500">{perms.filter((p) => value.includes(p)).length} of {perms.length}</span>
          </header>
          <ul className="divide-y divide-slate-100">
            {perms.map((p) => (
              <li key={p} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="text-slate-700">{PERMISSION_LABELS[p] ?? p}</span>
                <Toggle label={PERMISSION_LABELS[p] ?? p} checked={value.includes(p)} disabled={disabled || !allowed(p)} onChange={(v) => toggle(p, v)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
