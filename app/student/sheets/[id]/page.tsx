import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2, StickyNote } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { addProblemsAction, deleteProblemAction, deleteSheetAction, saveProblemNoteAction, setProblemStatusAction } from "@/app/actions/sheets";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/common";
import { DifficultyTag } from "@/components/student/ui";
import { cn } from "@/lib/utils";

export default async function SheetDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string; topic?: string; diff?: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  const sp = await searchParams;
  const sheet = await db.sheet.findFirst({ where: { id, ownerId: student.id }, include: { problems: { orderBy: { order: "asc" } } } });
  if (!sheet) notFound();

  const all = sheet.problems;
  const solved = all.filter((p) => p.status === "SOLVED").length;
  const revisit = all.filter((p) => p.status === "REVISIT").length;
  const pct = all.length ? Math.round((solved / all.length) * 100) : 0;
  const byDiff = (d: string) => ({ total: all.filter((p) => p.difficulty === d).length, done: all.filter((p) => p.difficulty === d && p.status === "SOLVED").length });
  const filtered = all.filter((p) => (!sp.status || p.status === sp.status) && (!sp.topic || p.topic === sp.topic) && (!sp.diff || p.difficulty === sp.diff));
  const topics = [...new Set(all.map((p) => p.topic))];
  const groups = topics.map((t) => ({ topic: t, items: filtered.filter((p) => p.topic === t), total: all.filter((p) => p.topic === t).length, done: all.filter((p) => p.topic === t && p.status === "SOLVED").length })).filter((g) => g.items.length);

  const q = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ status: sp.status, topic: sp.topic, diff: sp.diff, ...patch }).forEach(([k, v]) => v && p.set(k, v));
    return `/student/sheets/${sheet.id}${p.toString() ? `?${p}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <Link href="/student/sheets" className="text-sm font-bold underline">← All sheets</Link>
      <div className="k-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-6 border-b-[1.5px] border-ink p-6" style={{ background: sheet.color }}>
          <div className="relative grid h-24 w-24 place-items-center rounded-full border-[1.5px] border-ink bg-white" style={{ background: `conic-gradient(#0e0e0e ${pct * 3.6}deg, #fff 0)` }}>
            <span className="grid h-[76px] w-[76px] place-items-center rounded-full border-[1.5px] border-ink bg-white font-display text-2xl font-extrabold">{pct}%</span>
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-wide">{sheet.source === "CUSTOM" ? "Custom sheet" : "Template sheet"}</p>
            <h1 className="font-display text-3xl font-bold">{sheet.name}</h1>
            <p className="mt-1 text-sm font-bold">{solved}/{all.length} solved · {revisit} to revisit · +{solved * 2} pts</p>
            {sheet.sourceUrl && (
              <a href={sheet.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline">
                Source <ExternalLink size={11} />
              </a>
            )}
          </div>
          <div className="flex gap-3">
            {(["EASY", "MEDIUM", "HARD"] as const).map((d) => {
              const x = byDiff(d);
              return (
                <div key={d} className="rounded-2xl border-[1.5px] border-ink bg-white px-3 py-2 text-center">
                  <DifficultyTag d={d} />
                  <p className="mt-1 font-display text-lg font-bold">{x.done}/{x.total}</p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 p-4">
          {[
            [undefined, "All"],
            ["TODO", "To do"],
            ["SOLVED", "Solved"],
            ["REVISIT", "Revisit"],
          ].map(([v, l]) => (
            <Link key={l} href={q({ status: v })} className={cn("k-chip px-3 py-1", sp.status === v ? "bg-ink text-white" : "bg-white")}>{l}</Link>
          ))}
          <span className="mx-1 h-5 w-px bg-neutral-300" />
          {[undefined, "EASY", "MEDIUM", "HARD"].map((d) => (
            <Link key={d ?? "any"} href={q({ diff: d })} className={cn("k-chip px-3 py-1", sp.diff === d ? "bg-ink text-white" : "bg-white")}>{d ? d[0] + d.slice(1).toLowerCase() : "Any difficulty"}</Link>
          ))}
          {sp.topic && <Link href={q({ topic: undefined })} className="k-chip bg-k-yellow px-3 py-1">Topic: {sp.topic} ✕</Link>}
        </div>
      </div>

      {groups.map((g) => (
        <section key={g.topic} className="k-card overflow-hidden">
          <div className="flex items-center justify-between border-b-[1.5px] border-ink bg-neutral-50 px-5 py-3">
            <Link href={q({ topic: g.topic })} className="font-display text-lg font-bold hover:underline">{g.topic}</Link>
            <div className="flex items-center gap-3">
              <div className="k-progress w-32"><div style={{ width: `${Math.max(4, (g.done / g.total) * 100)}%` }} /></div>
              <span className="text-sm font-bold">{g.done}/{g.total}</span>
            </div>
          </div>
          <ul>
            {g.items.map((p) => (
              <li key={p.id} className={cn("border-b border-dashed border-neutral-300 px-5 py-3 last:border-0", p.status === "SOLVED" && "bg-k-mint/25", p.status === "REVISIT" && "bg-k-yellow/25")}>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex gap-1">
                    {(["TODO", "SOLVED", "REVISIT"] as const).map((st) => (
                      <form key={st} action={setProblemStatusAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="status" value={st} />
                        <button
                          title={st === "TODO" ? "Mark to do" : st === "SOLVED" ? "Mark solved" : "Mark to revisit"}
                          className={cn("grid h-7 w-7 place-items-center rounded-lg border-[1.5px] text-xs font-bold", p.status === st ? "border-ink shadow-[2px_2px_0_#0e0e0e]" : "border-neutral-300 text-neutral-400 hover:border-ink", p.status === st && (st === "SOLVED" ? "bg-emerald-400" : st === "REVISIT" ? "bg-k-yellow" : "bg-white"))}
                        >
                          {st === "TODO" ? "○" : st === "SOLVED" ? "✓" : "↻"}
                        </button>
                      </form>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noreferrer" className={cn("inline-flex items-center gap-1 font-semibold hover:underline", p.status === "SOLVED" && "text-neutral-500 line-through")}>
                        {p.title} <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="font-semibold">{p.title}</span>
                    )}
                  </div>
                  <DifficultyTag d={p.difficulty} />
                  <details className="group">
                    <summary className={cn("flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold hover:bg-white", p.notes && "text-k-cta")}>
                      <StickyNote size={13} /> {p.notes ? "Note" : "Add note"}
                    </summary>
                    <form action={saveProblemNoteAction} className="absolute right-6 z-10 mt-2 w-80 rounded-2xl border-[1.5px] border-ink bg-white p-3 shadow-neo">
                      <input type="hidden" name="id" value={p.id} />
                      <textarea name="notes" rows={4} defaultValue={p.notes ?? ""} className="k-input text-xs" placeholder="Approach, complexity, edge cases…" />
                      <SubmitButton className="k-btn-dark k-btn-sm mt-2">Save note</SubmitButton>
                    </form>
                  </details>
                  <form action={deleteProblemAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <ConfirmButton message="Remove this problem from the sheet?" className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-100 hover:text-red-700">
                      <Trash2 size={13} />
                    </ConfirmButton>
                  </form>
                </div>
                {p.notes && <p className="ml-[104px] mt-1 whitespace-pre-line text-xs text-neutral-600">📝 {p.notes}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && <p className="text-center text-sm font-semibold text-neutral-600">No problems match these filters.</p>}

      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="k-card p-5">
          <h2 className="k-sub">Add problems</h2>
          <ActionForm action={addProblemsAction} theme="k" resetOnSuccess className="mt-3">
            <input type="hidden" name="sheetId" value={sheet.id} />
            <textarea name="problems" rows={3} className="k-input font-mono text-xs" placeholder={"https://leetcode.com/problems/…\nTitle | URL | Topic | Difficulty"} />
            <SubmitButton className="k-btn-dark k-btn-sm mt-2">Add</SubmitButton>
          </ActionForm>
        </div>
        <form action={deleteSheetAction} className="self-end">
          <input type="hidden" name="id" value={sheet.id} />
          <ConfirmButton message="Delete this sheet and all its progress?" className="k-btn-light k-btn-sm text-red-700">Delete sheet</ConfirmButton>
        </form>
      </div>
    </div>
  );
}
