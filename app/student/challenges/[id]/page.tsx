import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBJECT_NAMES } from "@/lib/utils";
import { KAvatar } from "@/components/student/ui";
import { QuizPlayer } from "@/components/student/QuizPlayer";
import { cn } from "@/lib/utils";

type Q = { question: string; options: string[]; answerIndex: number; explanation?: string | null };

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  const c = await db.challenge.findUnique({ where: { id }, include: { challenger: { include: { user: { select: { name: true } } } }, opponent: { include: { user: { select: { name: true } } } } } });
  if (!c || (c.challengerId !== student.id && c.opponentId !== student.id)) notFound();
  const qs = c.questions as unknown as Q[];
  const isChallenger = c.challengerId === student.id;
  const myScore = isChallenger ? c.challengerScore : c.opponentScore;
  const canPlay = c.status === "ACTIVE" && myScore === null && !(isChallenger && c.mode === "CUSTOM");
  const myAnswers = ((isChallenger ? c.challengerAnswers : c.opponentAnswers) as number[] | null) ?? null;
  const revealAnswers = c.status === "COMPLETED" || (isChallenger && c.mode === "CUSTOM");
  const iWon = c.winnerId === student.id;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/student/challenges" className="text-sm font-bold underline">← All challenges</Link>

      <div className="k-card overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b-[1.5px] border-ink bg-k-yellow p-5">
          <div className="flex flex-col items-center text-center">
            <KAvatar name={c.challenger.user.name} hue={c.challenger.avatarHue} size={56} />
            <p className="mt-1 max-w-[9rem] truncate text-sm font-bold">{c.challenger.user.name}</p>
            {c.mode === "DUEL" && <p className="font-display text-3xl font-extrabold">{c.challengerScore ?? "?"}</p>}
          </div>
          <div className="text-center">
            <span className="rounded-full border-[1.5px] border-ink bg-k-hot px-3 py-1 font-display text-lg font-bold text-white">{c.mode === "DUEL" ? "VS" : "QUIZ"}</span>
            <p className="mt-2 text-xs font-bold uppercase">{SUBJECT_NAMES[c.subject] ?? c.subject}</p>
            <p className="text-xs font-semibold text-neutral-600">{qs.length} questions</p>
          </div>
          <div className="flex flex-col items-center text-center">
            <KAvatar name={c.opponent.user.name} hue={c.opponent.avatarHue} size={56} />
            <p className="mt-1 max-w-[9rem] truncate text-sm font-bold">{c.opponent.user.name}</p>
            <p className="font-display text-3xl font-extrabold">{c.opponentScore ?? "?"}</p>
          </div>
        </div>
        {c.message && <p className="border-b-[1.5px] border-ink bg-white px-5 py-3 text-sm">💬 “{c.message}”</p>}
        <div className="p-6">
          {canPlay ? (
            <QuizPlayer challengeId={c.id} subject={SUBJECT_NAMES[c.subject] ?? c.subject} questions={qs.map((q) => ({ question: q.question, options: q.options }))} />
          ) : c.status === "COMPLETED" ? (
            <div className="text-center">
              {c.mode === "DUEL" ? (
                <>
                  <p className="text-5xl">{iWon ? "🏆" : "😤"}</p>
                  <p className="mt-2 font-display text-3xl font-bold">{iWon ? "You won!" : "You lost this one"}</p>
                  <p className="mt-1 text-sm text-neutral-600">
                    Time: {((c.challengerTime ?? 0) / 1000).toFixed(1)}s vs {((c.opponentTime ?? 0) / 1000).toFixed(1)}s · {iWon ? "+33 pts" : "+8 pts for playing"}
                  </p>
                  <Link href={`/student/challenges?to=${isChallenger ? c.opponentId : c.challengerId}`} className="k-btn-dark k-btn-sm mt-4">Rematch ⚔️</Link>
                </>
              ) : (
                <>
                  <p className="text-5xl">🧠</p>
                  <p className="mt-2 font-display text-3xl font-bold">{c.opponent.user.name.split(" ")[0]} scored {c.opponentScore}/{qs.length}</p>
                </>
              )}
            </div>
          ) : c.status === "DECLINED" ? (
            <p className="text-center font-bold">This challenge was declined.</p>
          ) : (
            <p className="text-center font-bold">⏳ Waiting for {isChallenger ? c.opponent.user.name : c.challenger.user.name} to play. You scored {myScore ?? "—"}/{qs.length}.</p>
          )}
        </div>
      </div>

      {(revealAnswers || (myAnswers && c.status !== "ACTIVE")) && (
        <div className="space-y-3">
          <h2 className="k-sub">Answers</h2>
          {qs.map((q, i) => (
            <div key={i} className="k-card p-4">
              <p className="font-bold">{i + 1}. {q.question}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, k) => (
                  <div key={k} className={cn("rounded-xl border-[1.5px] px-3 py-2 text-sm", k === q.answerIndex ? "border-ink bg-k-mint font-bold" : myAnswers?.[i] === k ? "border-ink bg-red-100" : "border-neutral-200")}>
                    {String.fromCharCode(65 + k)}. {o} {myAnswers?.[i] === k && <span className="text-xs">(you)</span>}
                  </div>
                ))}
              </div>
              {q.explanation && <p className="mt-2 text-xs text-neutral-600">💡 {q.explanation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
