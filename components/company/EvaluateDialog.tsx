"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { ActionForm, SubmitButton, type ActionState } from "@/components/common";
import { cn } from "@/lib/utils";

export function EvaluateDialog({
  action,
  applicationId,
  studentName,
  roundName,
  maxScore,
  passScore,
  isLast,
  currentScore,
  currentRemarks,
  small,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  applicationId: string;
  studentName: string;
  roundName: string;
  maxScore: number;
  passScore: number | null;
  isLast: boolean;
  currentScore?: number | null;
  currentRemarks?: string | null;
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<"CLEAR" | "FAIL" | "SAVE">("CLEAR");
  const [score, setScore] = useState<string>(currentScore != null ? String(currentScore) : "");
  const cut = passScore ?? Math.round(maxScore / 2);

  return (
    <>
      <button type="button" className={cn("p-btn-blue", small ? "px-2 py-1 text-[11px]" : "p-btn-sm")} onClick={() => setOpen(true)}>
        Evaluate
      </button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="w-full max-w-md rounded-xl border border-sb-line bg-white p-5 shadow-2xl animate-pop">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-sb-text">{roundName}</p>
                <h3 className="text-lg font-semibold">{studentName}</h3>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-btn-ghost p-btn-sm">
                <X size={16} />
              </button>
            </div>
            <ActionForm action={action} className="mt-4 space-y-4" onSuccess={() => setTimeout(() => setOpen(false), 700)}>
              <input type="hidden" name="applicationId" value={applicationId} />
              <input type="hidden" name="decision" value={decision} />
              <div>
                <label className="p-label">
                  Score (out of {maxScore}, cut-off {cut})
                </label>
                <input
                  name="score"
                  type="number"
                  min={0}
                  max={maxScore}
                  step="0.5"
                  value={score}
                  onChange={(e) => {
                    setScore(e.target.value);
                    if (e.target.value !== "") setDecision(Number(e.target.value) >= cut ? "CLEAR" : "FAIL");
                  }}
                  className="p-input"
                  autoFocus
                />
              </div>
              <div>
                <label className="p-label">Remarks</label>
                <textarea name="remarks" rows={2} defaultValue={currentRemarks ?? ""} className="p-input" placeholder="Strong DSA, good communication…" />
              </div>
              <div>
                <label className="p-label">Decision</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["CLEAR", isLast ? "Clear → Select" : "Clear → Next", "border-emerald-300 bg-emerald-50 text-emerald-700"],
                      ["FAIL", "Not cleared", "border-red-300 bg-red-50 text-red-700"],
                      ["SAVE", "Save score only", "border-blue-300 bg-blue-50 text-blue-700"],
                    ] as const
                  ).map(([k, label, tone]) => (
                    <button key={k} type="button" onClick={() => setDecision(k)} className={cn("rounded-lg border px-2 py-2 text-xs font-medium", decision === k ? tone : "border-sb-line bg-white text-sb-text hover:bg-sb-hover")}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <SubmitButton className="p-btn-primary w-full" pendingText="Saving…">
                Save evaluation
              </SubmitButton>
            </ActionForm>
          </div>
        </div>
      )}
    </>
  );
}
