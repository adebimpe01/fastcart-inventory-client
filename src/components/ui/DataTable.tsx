import { cn } from "@/lib/format";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

// Table on md+ screens, stacked cards on phones (pass renderCard for a custom card).
export function DataTable<T extends { id: string }>({ columns, rows, onRowClick, renderCard, empty = "Nothing here yet" }: {
  columns: Column<T>[]; rows: T[]; onRowClick?: (row: T) => void;
  renderCard?: (row: T) => React.ReactNode; empty?: string;
}) {
  if (rows.length === 0)
    return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{empty}</div>;

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>{columns.map((c) => <th key={c.key} className={cn("px-4 py-3.5", c.className)}>{c.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                className={cn("transition-colors", onRowClick && "cursor-pointer hover:bg-brand-50/50")}
              >
                {columns.map((c) => <td key={c.key} className={cn("px-4 py-4 align-middle", c.className)}>{c.render(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div
            key={row.id}
            onClick={() => onRowClick?.(row)}
            className={cn("rounded-xl border border-slate-200 bg-white p-4 shadow-card", onRowClick && "cursor-pointer active:bg-slate-50")}
          >
            {renderCard ? renderCard(row) : (
              <dl className="space-y-2">
                {columns.map((c) => (
                  <div key={c.key} className="flex items-center justify-between gap-3">
                    <dt className="text-xs text-slate-500">{c.header}</dt>
                    <dd className="text-sm">{c.render(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
