"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/common";
import { createChallengeAction } from "@/app/actions/social";
import { cn } from "@/lib/utils";

type Q = { question: string; options: string[]; answerIndex: number };
const blank = (): Q => ({ question: "", options: ["", "", "", ""], answerIndex: 0 });

export function ChallengeComposer({ subjects, classmates, defaultOpponent }: { subjects: { key: string; name: string }[]; classmates: { id: string; name: string; roll: string }[]; defaultOpponent?: string }) {
  const [mode, setMode] = useState<"DUEL" | "CUSTOM">("DUEL");
  const [qs, setQs] = useState<Q[]>([blank()]);
  const update = (i: number, patch: Partial<Q>) => setQs((all) => all.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  return (
    <ActionForm action={createChallengeAction} theme="k" className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="questions" value={JSON.stringify(qs)} />
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["DUEL", "⚔️ Duel", "Same random questions for both — higher score wins (tie → faster)."],
            ["CUSTOM", "🧠 Quiz a friend", "Write your own questions on what you studied together."],
          ] as const
        ).map(([m, t, d]) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-2xl border-[1.5px] p-3 text-left", mode === m ? "border-ink bg-k-yellow shadow-neo-sm" : "border-neutral-300 bg-white")}>
            <p className="font-display font-bold">{t}</p>
            <p className="text-xs text-neutral-600">{d}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="k-label">Opponent</label>
          <input name="opponent" list="classmates" required defaultValue={defaultOpponent} className="k-input" placeholder="Email or roll number" />
          <datalist id="classmates">
            {classmates.map((c) => (
              <option key={c.id} value={c.roll}>{c.name}</option>
            ))}
          </datalist>
        </div>
        <div>
          <label className="k-label">Subject</label>
          <select name="subject" className="k-input" defaultValue="DSA">
            {subjects.map((s) => (
              <option key={s.key} value={s.key}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>
      {mode === "DUEL" ? (
        <div>
          <label className="k-label">Questions</label>
          <select name="count" className="k-input" defaultValue="5">
            <option value="3">3 — quick</option>
            <option value="5">5 — standard</option>
            <option value="8">8 — marathon</option>
          </select>
        </div>
      ) : (
        <div className="space-y-3">
          {qs.map((q, i) => (
            <div key={i} className="rounded-2xl border-[1.5px] border-ink bg-neutral-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Question {i + 1}</span>
                {qs.length > 1 && (
                  <button type="button" onClick={() => setQs((a) => a.filter((_, j) => j !== i))} className="rounded-lg p-1 hover:bg-red-100">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <input value={q.question} onChange={(e) => update(i, { question: e.target.value })} className="k-input mt-2" placeholder="What is…?" />
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, k) => (
                  <label key={k} className={cn("flex items-center gap-2 rounded-xl border-[1.5px] bg-white px-2", q.answerIndex === k ? "border-emerald-500" : "border-neutral-300")}>
                    <input type="radio" name={`ans-${i}`} checked={q.answerIndex === k} onChange={() => update(i, { answerIndex: k })} title="Correct answer" />
                    <input value={o} onChange={(e) => update(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} className="w-full bg-transparent py-2 text-sm outline-none" placeholder={`Option ${k + 1}`} />
                  </label>
                ))}
              </div>
              <p className="mt-1 text-[11px] font-semibold text-neutral-500">Select the radio next to the correct option.</p>
            </div>
          ))}
          {qs.length < 10 && (
            <button type="button" onClick={() => setQs((a) => [...a, blank()])} className="k-btn-light k-btn-sm">
              <Plus size={14} /> Add question
            </button>
          )}
        </div>
      )}
      <div>
        <label className="k-label">Message (optional)</label>
        <input name="message" className="k-input" placeholder="Bet you can't beat me on graphs 😏" />
      </div>
      <SubmitButton className="k-btn-dark w-full" pendingText="Sending…">{mode === "DUEL" ? "Start duel ⚔️" : "Send quiz 🧠"}</SubmitButton>
    </ActionForm>
  );
}
