import { cn } from "@/lib/utils";
import { ROUND_TYPES } from "@/lib/utils";

type Step = { id: string; name: string; order: number; type?: string; active: number; cleared: number; failed: number };

/** Linear stepper: Applied → rounds → Selected, with candidate counts at each step. */
export function PipelineSteps({ steps, applied, selected }: { steps: Step[]; applied: number; selected: number }) {
  const cols = [
    { key: "applied", title: "Applied", sub: "Awaiting round 1", main: applied, extra: null as React.ReactNode, tone: "bg-sky-50 border-sky-200" },
    ...steps.map((s) => ({
      key: s.id,
      title: `${s.order}. ${s.name}`,
      sub: s.type ? ROUND_TYPES[s.type] ?? s.type : "",
      main: s.active,
      extra: (
        <span className="flex gap-2 text-[11px]">
          <span className="text-emerald-700">✓ {s.cleared}</span>
          <span className="text-red-600">✗ {s.failed}</span>
        </span>
      ),
      tone: s.active ? "bg-indigo-50 border-indigo-200" : "bg-white border-sb-line",
    })),
    { key: "selected", title: "Selected", sub: "Offers", main: selected, extra: null, tone: "bg-emerald-50 border-emerald-200" },
  ];
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
      {cols.map((c, i) => (
        <div key={c.key} className="flex items-center gap-2">
          <div className={cn("min-w-[150px] rounded-lg border px-3 py-2.5", c.tone)}>
            <p className="truncate text-xs font-medium">{c.title}</p>
            {c.sub && <p className="truncate text-[11px] text-sb-text">{c.sub}</p>}
            <p className="mt-1 text-xl font-semibold tabular-nums">{c.main}</p>
            <p className="text-[11px] text-sb-text">{c.key === "selected" ? "selected" : c.key === "applied" ? "waiting" : "in this round"}</p>
            {c.extra}
          </div>
          {i < cols.length - 1 && <span className="text-neutral-300">→</span>}
        </div>
      ))}
    </div>
  );
}
