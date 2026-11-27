import { PageHeader } from "@/components/ui/PageHeader";

export function ComingSoon({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
        This module is coming in the next phase.
      </div>
    </>
  );
}
