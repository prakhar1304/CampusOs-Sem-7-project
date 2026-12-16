import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { addTemplateSheetAction, createCustomSheetAction } from "@/app/actions/sheets";
import { ActionForm, SubmitButton } from "@/components/common";
import { KEmpty, KHeader } from "@/components/student/ui";

export const metadata = { title: "Sheets" };

export default async function SheetsPage() {
  const { student } = await requireStudent();
  const [sheets, templates, statusCounts] = await Promise.all([
    db.sheet.findMany({ where: { ownerId: student.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { problems: true } } } }),
    db.sheetTemplate.findMany({ orderBy: { name: "asc" } }),
    db.sheetProblem.groupBy({ by: ["sheetId", "status"], where: { sheet: { ownerId: student.id } }, _count: true }),
  ]);
  const solvedOf = (id: string, st = "SOLVED") => statusCounts.find((c) => c.sheetId === id && c.status === st)?._count ?? 0;
  const mine = new Set(sheets.map((s) => s.source));

  return (
    <div className="space-y-8">
      <KHeader emoji="📜" title="Bring your own" highlight="sheet" sub="Track Striver, NeetCode, Love Babbar, SQL 50 — or any list of problems. Every solve = 2 points." />

      <section>
        <h2 className="k-sub mb-3">My sheets</h2>
        {sheets.length === 0 ? (
          <KEmpty emoji="🗒️" title="No sheets yet" text="Pick a popular sheet below or create your own from links." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sheets.map((s) => {
              const solved = solvedOf(s.id);
              const revisit = solvedOf(s.id, "REVISIT");
              const pct = s._count.problems ? Math.round((solved / s._count.problems) * 100) : 0;
              return (
                <Link key={s.id} href={`/student/sheets/${s.id}`} className="k-card k-card-hover overflow-hidden">
                  <div className="border-b-[1.5px] border-ink px-5 py-4" style={{ background: s.color }}>
                    <p className="text-xs font-bold uppercase tracking-wide">{s.source === "CUSTOM" ? "Custom sheet" : "Template"}</p>
                    <p className="font-display text-xl font-bold leading-tight">{s.name}</p>
                  </div>
                  <div className="p-5">
                    <div className="flex items-end justify-between">
                      <p className="font-display text-3xl font-extrabold">{pct}%</p>
                      <p className="text-sm font-bold text-neutral-600">{solved}/{s._count.problems} solved</p>
                    </div>
                    <div className="k-progress mt-2"><div style={{ width: `${Math.max(3, pct)}%` }} /></div>
                    {revisit > 0 && <p className="mt-2 text-xs font-bold text-amber-700">🔁 {revisit} marked to revisit</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="k-sub mb-3">Popular sheets</h2>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {templates.map((t) => (
            <div key={t.id} className="k-card flex flex-col p-5" style={{ background: t.color }}>
              <p className="text-xs font-bold uppercase tracking-wide">by {t.author}</p>
              <p className="mt-1 font-display text-lg font-bold leading-tight">{t.name}</p>
              <p className="mt-2 flex-1 text-sm text-neutral-800">{t.description}</p>
              <p className="mt-2 text-xs font-bold">{(t.problems as any[]).length} problems</p>
              <form action={addTemplateSheetAction} className="mt-3">
                <input type="hidden" name="slug" value={t.slug} />
                <SubmitButton className={mine.has(t.slug) ? "k-btn-light k-btn-sm" : "k-btn-dark k-btn-sm"} pendingText="Adding…">{mine.has(t.slug) ? "Open my copy" : "+ Add to my sheets"}</SubmitButton>
              </form>
            </div>
          ))}
        </div>
      </section>

      <section className="k-card p-6">
        <h2 className="k-sub">Create a custom sheet</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Link a public Google Sheet / CSV (shared as “Anyone with the link”) or a page with problem links — and/or paste problems below, one per line. Formats: just a URL, <code className="rounded bg-neutral-100 px-1">Title | URL | Topic | Difficulty</code>, or CSV.
        </p>
        <ActionForm action={createCustomSheetAction} theme="k" className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="k-label">Sheet name</label>
            <input name="name" required className="k-input" placeholder="My Google OA list" />
          </div>
          <div>
            <label className="k-label">Sheet link (optional)</label>
            <input name="sourceUrl" type="url" className="k-input" placeholder="https://docs.google.com/spreadsheets/d/…" />
          </div>
          <div className="md:col-span-2">
            <label className="k-label">Problems</label>
            <textarea
              name="problems"
              rows={6}
              className="k-input font-mono text-xs"
              placeholder={"https://leetcode.com/problems/two-sum/\nLRU Cache | https://leetcode.com/problems/lru-cache/ | Design | Medium\nNumber of Islands, https://leetcode.com/problems/number-of-islands/, Graphs, Medium"}
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="k-label mb-0">Colour</label>
            {["#fde68a", "#c9b8f5", "#b8f0d8", "#b5cae9", "#ffd2b3", "#f9a8d4"].map((c, i) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="color" value={c} defaultChecked={i === 0} className="peer sr-only" />
                <span className="block h-7 w-7 rounded-full border-[1.5px] border-ink peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2" style={{ background: c }} />
              </label>
            ))}
          </div>
          <div className="md:text-right">
            <SubmitButton className="k-btn-dark" pendingText="Importing…">Create sheet →</SubmitButton>
          </div>
        </ActionForm>
      </section>
    </div>
  );
}
