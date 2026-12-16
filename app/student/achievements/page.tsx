import { ExternalLink, Trash2 } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACHIEVEMENT_CATEGORIES, formatDate } from "@/lib/utils";
import { addAchievementAction, deleteAchievementAction } from "@/app/actions/student";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/common";
import { KEmpty, KHeader, KStatus } from "@/components/student/ui";

export const metadata = { title: "Achievements" };

const EMOJI: Record<string, string> = { HACKATHON: "💻", CERTIFICATION: "📜", INTERNSHIP: "💼", COMPETITION: "🏁", PUBLICATION: "📝", OPEN_SOURCE: "🌍", OTHER: "⭐" };
const CARD: Record<string, string> = { HACKATHON: "bg-k-pink", CERTIFICATION: "bg-k-sky", INTERNSHIP: "bg-k-mint", COMPETITION: "bg-k-yellow", PUBLICATION: "bg-k-lilac", OPEN_SOURCE: "bg-k-peach", OTHER: "bg-white" };

export default async function AchievementsPage() {
  const { student } = await requireStudent();
  const items = await db.achievement.findMany({ where: { studentId: student.id }, orderBy: [{ status: "asc" }, { date: "desc" }] });
  const verifiedPts = items.filter((i) => i.status === "VERIFIED").reduce((s, i) => s + i.points, 0);

  return (
    <div>
      <KHeader emoji="🏅" title="Your" highlight="achievements" sub={`Hackathons, certifications, internships & more. Verified by the placement cell → ${verifiedPts} points earned so far.`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          {items.length === 0 ? (
            <KEmpty emoji="🏆" title="No achievements yet" text="Add your first hackathon, certificate or internship — it’s worth points once verified." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((a) => (
                <div key={a.id} className={`k-card p-5 ${CARD[a.category] ?? "bg-white"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-3xl">{EMOJI[a.category] ?? "⭐"}</span>
                    <div className="flex items-center gap-2">
                      {a.status === "VERIFIED" && <span className="k-chip bg-ink text-white">+{a.points} pts</span>}
                      <KStatus status={a.status} />
                    </div>
                  </div>
                  <p className="mt-2 font-display text-lg font-bold leading-snug">{a.title}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-neutral-700">
                    {ACHIEVEMENT_CATEGORIES[a.category]} · {a.level.toLowerCase()} {a.position && `· ${a.position}`} · {formatDate(a.date)}
                  </p>
                  {a.description && <p className="mt-2 text-sm text-neutral-700">{a.description}</p>}
                  {a.reviewNote && <p className="mt-2 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-xs font-semibold">Placement cell: {a.reviewNote}</p>}
                  <div className="mt-3 flex items-center justify-between">
                    {a.proofUrl ? (
                      <a href={a.proofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold underline">
                        View proof <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="text-xs text-neutral-500">No proof link</span>
                    )}
                    {a.status !== "VERIFIED" && (
                      <form action={deleteAchievementAction}>
                        <input type="hidden" name="id" value={a.id} />
                        <ConfirmButton message="Delete this achievement?" className="rounded-full p-1.5 hover:bg-white">
                          <Trash2 size={14} />
                        </ConfirmButton>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="k-card h-fit p-5 xl:sticky xl:top-24">
          <h2 className="k-sub">Add an achievement</h2>
          <p className="mt-1 text-sm text-neutral-600">Add a proof link (certificate, Drive, LinkedIn post) so it gets verified quickly.</p>
          <ActionForm action={addAchievementAction} theme="k" resetOnSuccess className="mt-4 space-y-3">
            <div>
              <label className="k-label">Title</label>
              <input name="title" required className="k-input" placeholder="Smart India Hackathon 2026" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="k-label">Category</label>
                <select name="category" className="k-input" required defaultValue="HACKATHON">
                  {Object.entries(ACHIEVEMENT_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="k-label">Level</label>
                <select name="level" className="k-input" defaultValue="COLLEGE">
                  <option value="COLLEGE">College</option>
                  <option value="STATE">State</option>
                  <option value="NATIONAL">National</option>
                  <option value="INTERNATIONAL">International</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="k-label">Position</label>
                <input name="position" className="k-input" placeholder="Winner / Participant" />
              </div>
              <div>
                <label className="k-label">Date</label>
                <input name="date" type="date" className="k-input" />
              </div>
            </div>
            <div>
              <label className="k-label">Proof link</label>
              <input name="proofUrl" type="url" className="k-input" placeholder="https://" />
            </div>
            <div>
              <label className="k-label">Details</label>
              <textarea name="description" rows={3} className="k-input" placeholder="What did you build / learn?" />
            </div>
            <SubmitButton className="k-btn-dark w-full" pendingText="Submitting…">Submit for verification</SubmitButton>
          </ActionForm>
        </aside>
      </div>
    </div>
  );
}
