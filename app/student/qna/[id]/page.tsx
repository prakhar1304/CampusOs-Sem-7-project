import Link from "next/link";
import { notFound } from "next/navigation";
import { ThumbsUp, CheckCircle2 } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBJECT_NAMES, timeAgo } from "@/lib/utils";
import { acceptAnswerAction, answerQuestionAction, voteAnswerAction } from "@/app/actions/social";
import { ActionForm, SubmitButton } from "@/components/common";
import { KAvatar } from "@/components/student/ui";
import { cn } from "@/lib/utils";

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  const q = await db.forumQuestion.findUnique({
    where: { id },
    include: {
      author: { include: { user: { select: { name: true } } } },
      answers: { include: { author: { include: { user: { select: { name: true } } } }, votes: true }, orderBy: [{ accepted: "desc" }, { createdAt: "asc" }] },
    },
  });
  if (!q) notFound();
  if (q.authorId !== student.id) await db.forumQuestion.update({ where: { id }, data: { views: { increment: 1 } } });
  const answers = [...q.answers].sort((a, b) => Number(b.accepted) - Number(a.accepted) || b.votes.length - a.votes.length);
  const mine = q.authorId === student.id;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/student/qna" className="text-sm font-bold underline">← All questions</Link>
      <div className="k-card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="k-chip bg-k-lilac">{SUBJECT_NAMES[q.subject] ?? q.subject}</span>
          {q.tags.map((t) => (
            <span key={t} className="text-xs font-bold text-neutral-500">#{t}</span>
          ))}
          {q.solved && <span className="k-chip bg-k-mint">✓ Solved</span>}
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight">{q.title}</h1>
        <p className="mt-4 whitespace-pre-line leading-relaxed">{q.body}</p>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-neutral-600">
          <KAvatar name={q.author.user.name} hue={q.author.avatarHue} size={26} />
          <Link href={q.authorId === student.id ? "/student/profile" : `/student/u/${q.authorId}`} className="hover:underline">{q.author.user.name}</Link> · {timeAgo(q.createdAt)} · {q.views} views
        </div>
      </div>

      <h2 className="k-sub">{answers.length} answer{answers.length === 1 ? "" : "s"}</h2>
      <div className="space-y-4">
        {answers.map((a) => {
          const voted = a.votes.some((v) => v.studentId === student.id);
          return (
            <div key={a.id} className={cn("k-card flex gap-4 p-5", a.accepted && "bg-k-mint/40")}>
              <div className="flex flex-col items-center gap-2">
                <form action={voteAnswerAction}>
                  <input type="hidden" name="answerId" value={a.id} />
                  <button disabled={a.authorId === student.id} className={cn("grid h-10 w-10 place-items-center rounded-xl border-[1.5px] border-ink disabled:opacity-40", voted ? "bg-k-yellow" : "bg-white hover:bg-k-lemon")} title="Upvote">
                    <ThumbsUp size={16} />
                  </button>
                </form>
                <span className="font-display text-lg font-bold">{a.votes.length}</span>
              </div>
              <div className="min-w-0 flex-1">
                {a.accepted && (
                  <p className="mb-2 inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                    <CheckCircle2 size={15} /> Accepted answer
                  </p>
                )}
                <p className="whitespace-pre-line leading-relaxed">{a.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-neutral-600">
                  <KAvatar name={a.author.user.name} hue={a.author.avatarHue} size={24} />
                  <Link href={a.authorId === student.id ? "/student/profile" : `/student/u/${a.authorId}`} className="hover:underline">{a.author.user.name}</Link> · {timeAgo(a.createdAt)}
                  {mine && !a.accepted && (
                    <form action={acceptAnswerAction} className="ml-auto">
                      <input type="hidden" name="answerId" value={a.id} />
                      <SubmitButton className="k-btn-light k-btn-sm">✓ Accept answer</SubmitButton>
                    </form>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="k-card p-5">
        <h2 className="k-sub">Your answer</h2>
        <ActionForm action={answerQuestionAction} theme="k" resetOnSuccess className="mt-3">
          <input type="hidden" name="questionId" value={q.id} />
          <textarea name="body" rows={5} required className="k-input" placeholder="Explain it like you would to a friend…" />
          <SubmitButton className="k-btn-dark mt-3" pendingText="Posting…">Post answer</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
