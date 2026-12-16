"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitChallengeAction } from "@/app/actions/social";
import { cn } from "@/lib/utils";

type Q = { question: string; options: string[] };

export function QuizPlayer({ challengeId, questions, subject }: { challengeId: string; questions: Q[]; subject: string }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = useRef(0);
  const router = useRouter();

  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setElapsed(Date.now() - start.current), 250);
    return () => clearInterval(t);
  }, [started]);

  const choose = async (k: number) => {
    const next = [...answers];
    next[i] = k;
    setAnswers(next);
    if (i < questions.length - 1) {
      setTimeout(() => setI(i + 1), 180);
      return;
    }
    setSubmitting(true);
    const res = await submitChallengeAction(challengeId, next, Date.now() - start.current);
    if ("error" in res && res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }
    router.refresh();
  };

  if (!started)
    return (
      <div className="text-center">
        <p className="font-display text-2xl font-bold">{questions.length} questions · {subject}</p>
        <p className="mt-1 text-sm text-neutral-600">The timer starts when you hit Go. Faster wins ties — no going back!</p>
        <button
          onClick={() => {
            start.current = Date.now();
            setStarted(true);
          }}
          className="k-btn-dark mt-5 px-8 py-3 text-lg"
        >
          Go! 🚀
        </button>
      </div>
    );

  const q = questions[i];
  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm font-bold">
        <span>Question {i + 1} / {questions.length}</span>
        <span className="k-chip bg-k-lemon font-mono">⏱ {(elapsed / 1000).toFixed(1)}s</span>
      </div>
      <div className="k-progress mb-5"><div style={{ width: `${((i + (answers[i] !== undefined ? 1 : 0)) / questions.length) * 100}%` }} /></div>
      <p className="font-display text-2xl font-bold leading-snug">{q.question}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {q.options.map((o, k) => (
          <button
            key={k}
            disabled={submitting}
            onClick={() => choose(k)}
            className={cn("rounded-2xl border-[1.5px] border-ink p-4 text-left font-semibold transition-all hover:-translate-y-0.5 hover:shadow-neo-sm", answers[i] === k ? "bg-k-yellow shadow-neo-sm" : "bg-white")}
          >
            <span className="mr-2 inline-grid h-7 w-7 place-items-center rounded-lg border-[1.5px] border-ink bg-white font-display text-sm">{String.fromCharCode(65 + k)}</span>
            {o}
          </button>
        ))}
      </div>
      {submitting && <p className="mt-4 text-center font-bold">Scoring…</p>}
      {error && <p className="mt-4 rounded-xl border-[1.5px] border-ink bg-red-100 px-3 py-2 text-sm font-bold">{error}</p>}
    </div>
  );
}
