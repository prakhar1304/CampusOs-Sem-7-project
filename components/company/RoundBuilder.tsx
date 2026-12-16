"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ROUND_TYPES } from "@/lib/utils";

export type RoundDraft = { id?: string; name: string; type: string; maxScore: number | string; passScore: number | string | null; scheduledAt: string | null; description?: string | null };

const PRESETS: { name: string; type: string; maxScore: number; passScore: number }[] = [
  { name: "Online Assessment", type: "ASSESSMENT", maxScore: 100, passScore: 60 },
  { name: "QA Testing Round", type: "QA_TEST", maxScore: 100, passScore: 50 },
  { name: "AI Interview", type: "AI_ROUND", maxScore: 100, passScore: 60 },
  { name: "Technical Interview", type: "TECHNICAL", maxScore: 100, passScore: 60 },
  { name: "Group Discussion", type: "GROUP_DISCUSSION", maxScore: 50, passScore: 25 },
  { name: "HR Interview", type: "HR", maxScore: 50, passScore: 25 },
];

export function RoundBuilder({ initial, lockedIds = [] }: { initial?: RoundDraft[]; lockedIds?: string[] }) {
  const [rounds, setRounds] = useState<RoundDraft[]>(
    initial?.length
      ? initial
      : [
          { name: "Online Assessment", type: "ASSESSMENT", maxScore: 100, passScore: 60, scheduledAt: null },
          { name: "Technical Interview", type: "TECHNICAL", maxScore: 100, passScore: 60, scheduledAt: null },
          { name: "HR Interview", type: "HR", maxScore: 50, passScore: 25, scheduledAt: null },
        ],
  );

  const update = (i: number, patch: Partial<RoundDraft>) => setRounds((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, dir: -1 | 1) =>
    setRounds((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const c = [...rs];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const remove = (i: number) => setRounds((rs) => rs.filter((_, j) => j !== i));
  const add = (p?: (typeof PRESETS)[number]) => setRounds((rs) => [...rs, p ? { ...p, scheduledAt: null } : { name: "", type: "OTHER", maxScore: 100, passScore: 50, scheduledAt: null }]);

  return (
    <div>
      <input type="hidden" name="rounds" value={JSON.stringify(rounds)} />
      <ol className="space-y-3">
        {rounds.map((r, i) => {
          const locked = !!r.id && lockedIds.includes(r.id);
          return (
            <li key={r.id ?? `new-${i}`} className="rounded-xl border border-sb-line bg-neutral-50/60 p-3">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sb-heading text-xs font-semibold text-white">{i + 1}</span>
                <input className="p-input flex-1" placeholder="Round name" value={r.name} onChange={(e) => update(i, { name: e.target.value })} />
                <div className="flex shrink-0 items-center gap-0.5">
                  <button type="button" className="p-btn-ghost p-btn-sm" onClick={() => move(i, -1)} disabled={i === 0} title="Move up">
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" className="p-btn-ghost p-btn-sm" onClick={() => move(i, 1)} disabled={i === rounds.length - 1} title="Move down">
                    <ArrowDown size={14} />
                  </button>
                  <button type="button" className="p-btn-ghost p-btn-sm text-red-600" onClick={() => remove(i)} disabled={rounds.length === 1 || locked} title={locked ? "Round has candidates or scores" : "Remove"}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="mt-2 grid gap-2 pl-9 sm:grid-cols-4">
                <div>
                  <label className="p-label">Type</label>
                  <select className="p-input" value={r.type} onChange={(e) => update(i, { type: e.target.value })}>
                    {Object.entries(ROUND_TYPES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="p-label">Max score</label>
                  <input className="p-input" type="number" min={1} value={r.maxScore} onChange={(e) => update(i, { maxScore: e.target.value })} />
                </div>
                <div>
                  <label className="p-label">Pass score (cut-off)</label>
                  <input className="p-input" type="number" min={0} value={r.passScore ?? ""} onChange={(e) => update(i, { passScore: e.target.value })} />
                </div>
                <div>
                  <label className="p-label">Scheduled on</label>
                  <input className="p-input" type="date" value={r.scheduledAt ? r.scheduledAt.slice(0, 10) : ""} onChange={(e) => update(i, { scheduledAt: e.target.value || null })} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="p-btn-outline p-btn-sm" onClick={() => add()}>
          <Plus size={14} /> Custom round
        </button>
        <span className="text-xs text-sb-text">Quick add:</span>
        {PRESETS.map((p) => (
          <button key={p.name} type="button" className="rounded-full border border-sb-line bg-white px-2.5 py-1 text-xs hover:bg-sb-hover" onClick={() => add(p)}>
            + {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
