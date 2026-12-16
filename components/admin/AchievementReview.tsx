import { ExternalLink } from "lucide-react";
import { verifyAchievement, rejectAchievement } from "@/app/actions/admin";
import { SubmitButton } from "@/components/common";
import { StatusBadge } from "@/components/pro/ui";
import { suggestedAchievementPoints } from "@/lib/points";
import { ACHIEVEMENT_CATEGORIES, formatDate } from "@/lib/utils";

type A = {
  id: string;
  title: string;
  category: string;
  level: string;
  position: string | null;
  description: string | null;
  proofUrl: string | null;
  date: Date;
  status: string;
  points: number;
  reviewNote: string | null;
};

/** Achievement card with inline verify / reject controls. Server component. */
export function AchievementReview({ a, student }: { a: A; student?: React.ReactNode }) {
  const suggested = suggestedAchievementPoints(a.category, a.level, a.position);
  return (
    <div className="p-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {student && <div className="mb-1.5">{student}</div>}
          <p className="font-medium">{a.title}</p>
          <p className="mt-0.5 text-xs text-sb-text">
            {ACHIEVEMENT_CATEGORIES[a.category] ?? a.category} · {a.level.charAt(0) + a.level.slice(1).toLowerCase()} level{a.position ? ` · ${a.position}` : ""} · {formatDate(a.date)}
          </p>
          {a.description && <p className="mt-1.5 text-sm text-sb-text">{a.description}</p>}
          {a.proofUrl && (
            <a href={a.proofUrl} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-sb-blue hover:underline">
              View proof <ExternalLink size={12} />
            </a>
          )}
        </div>
        <div className="text-right">
          <StatusBadge status={a.status} />
          {a.status === "VERIFIED" && <p className="mt-1 text-sm font-semibold text-emerald-700">+{a.points} pts</p>}
        </div>
      </div>
      {a.reviewNote && a.status !== "PENDING" && <p className="mt-2 rounded-md bg-neutral-50 px-2.5 py-1.5 text-xs text-sb-text">Note: {a.reviewNote}</p>}
      <form action={verifyAchievement} className="mt-3 flex flex-wrap items-end gap-2 border-t border-sb-line pt-3">
        <input type="hidden" name="id" value={a.id} />
        <div className="w-28">
          <label className="p-label">Points</label>
          <input name="points" type="number" min={0} defaultValue={a.status === "VERIFIED" ? a.points : suggested} className="p-input" />
        </div>
        <div className="min-w-[160px] flex-1">
          <label className="p-label">Note (optional)</label>
          <input name="note" className="p-input" placeholder={a.status === "PENDING" ? "Reason if rejecting…" : "Update note"} />
        </div>
        <SubmitButton className="p-btn-success p-btn-sm py-2">{a.status === "VERIFIED" ? "Update" : "Verify"}</SubmitButton>
        {a.status !== "REJECTED" && (
          <SubmitButton formAction={rejectAchievement} className="p-btn-danger p-btn-sm py-2">
            Reject
          </SubmitButton>
        )}
      </form>
      {a.status === "PENDING" && <p className="mt-1.5 text-[11px] text-sb-text">Suggested: {suggested} pts based on category, level and position.</p>}
    </div>
  );
}
