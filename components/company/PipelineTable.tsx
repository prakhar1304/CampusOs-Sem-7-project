"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ActionForm, ConfirmButton, SubmitButton, type ActionState } from "@/components/common";
import { EvaluateDialog } from "./EvaluateDialog";
import { cn } from "@/lib/utils";

export type PipelineRow = {
  id: string;
  studentId: string;
  name: string;
  rollNo: string;
  branch: string;
  cgpa: number;
  points: number;
  status: string;
  currentRoundId: string | null;
  totalScore: number;
  results: Record<string, { score: number | null; status: string; remarks: string | null }>;
};
export type PipelineRound = { id: string; name: string; order: number; maxScore: number; passScore: number | null };

const STATUS_STYLE: Record<string, string> = {
  APPLIED: "bg-sky-50 text-sky-700 ring-sky-200",
  IN_PROCESS: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  SELECTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  WITHDRAWN: "bg-neutral-100 text-neutral-500 ring-neutral-200",
};

export function PipelineTable({
  rows,
  rounds,
  driveId,
  bulkAction,
  evaluateAction,
  selectDirectAction,
  rejectAction,
}: {
  rows: PipelineRow[];
  rounds: PipelineRound[];
  driveId: string;
  bulkAction: (p: ActionState, fd: FormData) => Promise<ActionState>;
  evaluateAction: (p: ActionState, fd: FormData) => Promise<ActionState>;
  selectDirectAction: (fd: FormData) => Promise<void>;
  rejectAction: (fd: FormData) => Promise<void>;
}) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const actionable = useMemo(() => rows.filter((r) => r.status === "APPLIED" || r.status === "IN_PROCESS"), [rows]);
  const allChecked = actionable.length > 0 && actionable.every((r) => sel.has(r.id));
  const toggle = (id: string) =>
    setSel((s) => {
      const c = new Set(s);
      c.has(id) ? c.delete(id) : c.add(id);
      return c;
    });
  const roundById = new Map(rounds.map((r) => [r.id, r]));
  const last = rounds[rounds.length - 1];

  return (
    <div className="p-card overflow-hidden">
      <ActionForm action={bulkAction} className="flex flex-wrap items-center gap-2 border-b border-sb-line bg-neutral-50 px-4 py-3" onSuccess={() => setSel(new Set())}>
        <input type="hidden" name="driveId" value={driveId} />
        {[...sel].map((id) => (
          <input key={id} type="hidden" name="ids" value={id} />
        ))}
        <span className="text-sm font-medium">{sel.size} selected</span>
        <select name="op" className="p-input w-auto py-1.5" defaultValue="ADVANCE">
          <option value="ADVANCE">Clear current round → next</option>
          <option value="FAIL">Mark current round not cleared</option>
          <option value="SELECT">Select directly (offer)</option>
          <option value="REJECT">Reject</option>
        </select>
        <input name="score" type="number" step="0.5" placeholder="Score (optional)" className="p-input w-40 py-1.5" />
        <SubmitButton className="p-btn-primary p-btn-sm" pendingText="Applying…">
          Apply to selected
        </SubmitButton>
      </ActionForm>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="p-table">
          <thead>
            <tr>
              <th className="w-8">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={() => setSel(allChecked ? new Set() : new Set(actionable.map((r) => r.id)))}
                  aria-label="Select all"
                />
              </th>
              <th>Candidate</th>
              <th>CGPA</th>
              <th>Points</th>
              <th>Current stage</th>
              {rounds.map((r) => (
                <th key={r.id} title={`Max ${r.maxScore}${r.passScore != null ? `, cut-off ${r.passScore}` : ""}`}>
                  R{r.order} · {r.name}
                </th>
              ))}
              <th>Total</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8 + rounds.length} className="py-10 text-center text-sb-text">
                  No candidates match these filters.
                </td>
              </tr>
            )}
            {rows.map((r) => {
              const cur = r.currentRoundId ? roundById.get(r.currentRoundId) : null;
              const evalRound = cur ?? (r.status === "APPLIED" ? rounds[0] : null);
              const canAct = r.status === "APPLIED" || r.status === "IN_PROCESS";
              return (
                <tr key={r.id}>
                  <td>
                    <input type="checkbox" disabled={!canAct} checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} />
                  </td>
                  <td>
                    <Link href={`/company/talent/${r.studentId}`} className="font-medium hover:text-sb-blue hover:underline">
                      {r.name}
                    </Link>
                    <p className="text-xs text-sb-text">
                      {r.rollNo} · {r.branch}
                    </p>
                  </td>
                  <td>{r.cgpa.toFixed(2)}</td>
                  <td>{r.points}</td>
                  <td className="whitespace-nowrap text-xs">{r.status === "SELECTED" ? "Offer" : r.status === "APPLIED" ? "Applied" : cur ? `R${cur.order} · ${cur.name}` : "—"}</td>
                  {rounds.map((rd) => {
                    const res = r.results[rd.id];
                    return (
                      <td key={rd.id} className="whitespace-nowrap">
                        {res ? (
                          <span
                            title={res.remarks ?? undefined}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
                              res.status === "CLEARED" ? "bg-emerald-50 text-emerald-700" : res.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700",
                            )}
                          >
                            {res.score ?? "—"}
                            <span className="text-[10px] opacity-70">{res.status === "CLEARED" ? "✓" : res.status === "FAILED" ? "✕" : "…"}</span>
                          </span>
                        ) : (
                          <span className="text-neutral-300">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="font-medium">{Math.round(r.totalScore * 10) / 10}</td>
                  <td>
                    <span className={cn("p-badge", STATUS_STYLE[r.status] ?? "")}>{r.status.replace("_", " ").toLowerCase()}</span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      {canAct && evalRound && (
                        <EvaluateDialog
                          action={evaluateAction}
                          applicationId={r.id}
                          studentName={r.name}
                          roundName={`Round ${evalRound.order}: ${evalRound.name}`}
                          maxScore={evalRound.maxScore}
                          passScore={evalRound.passScore}
                          isLast={evalRound.id === last?.id}
                          currentScore={r.results[evalRound.id]?.score}
                          currentRemarks={r.results[evalRound.id]?.remarks}
                        />
                      )}
                      {canAct && (
                        <form action={selectDirectAction}>
                          <input type="hidden" name="applicationId" value={r.id} />
                          <ConfirmButton className="p-btn-success p-btn-sm" message={`Select ${r.name} directly and skip the remaining rounds?`}>
                            Select
                          </ConfirmButton>
                        </form>
                      )}
                      {canAct && (
                        <form action={rejectAction}>
                          <input type="hidden" name="applicationId" value={r.id} />
                          <ConfirmButton className="p-btn-danger p-btn-sm" message={`Reject ${r.name}?`}>
                            Reject
                          </ConfirmButton>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
