import Link from "next/link";
import { MessageCircle, CheckCircle2, Eye } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBJECTS, SUBJECT_NAMES, timeAgo } from "@/lib/utils";
import { askQuestionAction } from "@/app/actions/social";
import { ActionForm, SubmitButton } from "@/components/common";
import { KAvatar, KEmpty, KHeader } from "@/components/student/ui";

export const metadata = { title: "Q&A" };

export default async function QnaPage({ searchParams }: { searchParams: Promise<{ subject?: string; filter?: string; q?: string }> }) {
  await requireStudent();
  const sp = await searchParams;
  const questions = await db.forumQuestion.findMany({
    where: {
      ...(sp.subject ? { subject: sp.subject } : {}),
      ...(sp.filter === "unanswered" ? { answers: { none: {} } } : sp.filter === "solved" ? { solved: true } : {}),
      ...(sp.q ? { OR: [{ title: { contains: sp.q, mode: "insensitive" as const } }, { body: { contains: sp.q, mode: "insensitive" as const } }] } : {}),
    },
    include: { author: { include: { user: { select: { name: true } } } }, _count: { select: { answers: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ subject: sp.subject, filter: sp.filter, ...patch }).forEach(([k, v]) => v && p.set(k, v));
    return `/student/qna${p.toString() ? `?${p}` : ""}`;
  };

  return (
    <div>
      <KHeader emoji="💬" title="Peer" highlight="Q&A" sub="Ask doubts, help classmates. +3 per answer, +15 when it’s accepted, +1 per upvote." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Link href={link({ subject: undefined })} className={`k-chip px-3 py-1 ${!sp.subject ? "bg-ink text-white" : "bg-white"}`}>All</Link>
            {SUBJECTS.map((s) => (
              <Link key={s} href={link({ subject: s })} className={`k-chip px-3 py-1 ${sp.subject === s ? "bg-ink text-white" : "bg-white"}`}>{s}</Link>
            ))}
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {[
              [undefined, "Newest"],
              ["unanswered", "Unanswered"],
              ["solved", "Solved"],
            ].map(([v, l]) => (
              <Link key={l} href={link({ filter: v })} className={`k-chip px-3 py-1 ${sp.filter === v ? "bg-k-yellow" : "bg-white"}`}>{l}</Link>
            ))}
            <form action="/student/qna" className="ml-auto">
              <input name="q" defaultValue={sp.q} placeholder="Search questions…" className="k-input w-56 py-1.5" />
            </form>
          </div>
          {questions.length === 0 ? (
            <KEmpty emoji="🤔" title="No questions here yet" text="Be the first to ask!" />
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <Link key={q.id} href={`/student/qna/${q.id}`} className="k-card k-card-hover flex gap-4 p-4">
                  <div className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-[1.5px] border-ink ${q.solved ? "bg-k-mint" : q._count.answers ? "bg-k-sky" : "bg-white"}`}>
                    <span className="font-display text-xl font-bold">{q._count.answers}</span>
                    <span className="text-[10px] font-bold uppercase">answers</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold leading-snug">
                      {q.solved && <CheckCircle2 size={16} className="mr-1 inline text-emerald-600" />}
                      {q.title}
                    </p>
                    <p className="mt-1 line-clamp-1 text-sm text-neutral-600">{q.body}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-neutral-500">
                      <span className="k-chip bg-k-lilac">{q.subject}</span>
                      {q.tags.map((t) => (
                        <span key={t}>#{t}</span>
                      ))}
                      <span className="ml-auto flex items-center gap-1.5">
                        <KAvatar name={q.author.user.name} hue={q.author.avatarHue} size={18} /> {q.author.user.name} · {timeAgo(q.createdAt)}
                      </span>
                      <span className="flex items-center gap-1"><Eye size={12} /> {q.views}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
        <aside className="k-card h-fit p-5 xl:sticky xl:top-24">
          <h2 className="k-sub flex items-center gap-2"><MessageCircle size={18} /> Ask a question</h2>
          <ActionForm action={askQuestionAction} theme="k" className="mt-4 space-y-3">
            <div>
              <label className="k-label">Title</label>
              <input name="title" required className="k-input" placeholder="Why does my BFS give the wrong distance?" />
            </div>
            <div>
              <label className="k-label">Subject</label>
              <select name="subject" className="k-input" defaultValue={sp.subject ?? "DSA"}>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{SUBJECT_NAMES[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="k-label">Details</label>
              <textarea name="body" rows={5} required className="k-input" placeholder="What did you try? Share code or the exact doubt." />
            </div>
            <div>
              <label className="k-label">Tags</label>
              <input name="tags" className="k-input" placeholder="graphs, bfs" />
            </div>
            <SubmitButton className="k-btn-dark w-full" pendingText="Posting…">Post question</SubmitButton>
          </ActionForm>
        </aside>
      </div>
    </div>
  );
}
