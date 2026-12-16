import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle, Globe } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkEligibility } from "@/lib/eligibility";
import { ctcLabel, formatDate, ROUND_TYPES } from "@/lib/utils";
import { applyAction, withdrawAction } from "@/app/actions/student";
import { ConfirmButton, SubmitButton } from "@/components/common";
import { KStatus } from "@/components/student/ui";

export default async function OpeningDetail({ params }: { params: Promise<{ id: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  const d = await db.drive.findUnique({ where: { id }, include: { company: true, rounds: { orderBy: { order: "asc" } }, _count: { select: { applications: true } } } });
  if (!d) notFound();
  const app = await db.application.findUnique({ where: { driveId_studentId: { driveId: d.id, studentId: student.id } }, include: { roundResults: true } });
  const active = app && app.status !== "WITHDRAWN" ? app : null;
  const e = checkEligibility(student, d);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Link href="/student/openings" className="text-sm font-bold underline">← All openings</Link>
        <div className="k-card p-6">
          <div className="flex flex-wrap items-start gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl border-[1.5px] border-ink font-display text-2xl font-bold text-white" style={{ background: d.company.logoColor }}>{d.company.name[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-neutral-600">{d.company.name} {d.company.industry && `· ${d.company.industry}`}</p>
              <h1 className="font-display text-3xl font-bold">{d.title}</h1>
              <p className="mt-1 text-sm font-semibold text-neutral-600">{d.role} · {d.location} · {d.openings} opening{d.openings > 1 ? "s" : ""} · {d._count.applications} applied</p>
            </div>
            <span className="k-chip bg-k-lemon px-3 py-1.5 font-display text-lg">{ctcLabel(d.ctc, d.jobType)}</span>
          </div>
          <div className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-neutral-800">{d.description}</div>
          {d.skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {d.skills.map((s) => (
                <span key={s} className="k-chip bg-k-sky">{s}</span>
              ))}
            </div>
          )}
          {d.company.website && (
            <a href={d.company.website} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-bold underline">
              <Globe size={14} /> {d.company.website.replace(/^https?:\/\//, "")}
            </a>
          )}
        </div>

        <div className="k-card p-6">
          <h2 className="k-sub">Selection process</h2>
          <ol className="relative mt-4 space-y-4 border-l-[1.5px] border-dashed border-ink pl-6">
            {d.rounds.map((r) => {
              const res = active?.roundResults.find((x) => x.roundId === r.id);
              const current = active?.currentRoundId === r.id && active.status === "IN_PROCESS";
              return (
                <li key={r.id} className="relative">
                  <span className={`absolute -left-[34px] grid h-5 w-5 place-items-center rounded-full border-[1.5px] border-ink text-[10px] font-bold ${res?.status === "CLEARED" ? "bg-emerald-400" : res?.status === "FAILED" ? "bg-red-300" : current ? "bg-k-yellow" : "bg-white"}`}>{r.order}</span>
                  <div className={`rounded-2xl border-[1.5px] p-3 ${current ? "border-ink bg-k-yellow/40 shadow-neo-sm" : "border-neutral-200 bg-white"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold">{r.name} <span className="text-xs font-semibold text-neutral-500">· {ROUND_TYPES[r.type] ?? r.type}</span></p>
                      {res && res.status !== "PENDING" ? <KStatus status={res.status} label={`${res.status === "CLEARED" ? "Cleared" : "Not cleared"}${res.score != null ? ` · ${res.score}/${r.maxScore}` : ""}`} /> : current ? <span className="k-chip bg-k-yellow">You’re here</span> : null}
                    </div>
                    {r.scheduledAt && <p className="mt-1 text-xs font-semibold text-neutral-600">📅 {formatDate(r.scheduledAt, { weekday: "short", day: "numeric", month: "short" })}</p>}
                    {res?.remarks && <p className="mt-1 text-xs text-neutral-700">“{res.remarks}”</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <div className={`k-card p-5 ${active ? "bg-k-sky" : e.eligible ? "bg-k-mint" : "bg-red-50"}`}>
          {active ? (
            <>
              <p className="font-display text-xl font-bold">You applied ✅</p>
              <p className="mt-1 text-sm">Applied {formatDate(active.appliedAt)}.</p>
              <div className="mt-3"><KStatus status={active.status} /></div>
              {active.status === "SELECTED" && <p className="mt-3 font-display text-lg font-bold">🎉 Offer: {ctcLabel(active.offerCtc ?? d.ctc, d.jobType)}</p>}
              {active.status === "APPLIED" && (
                <form action={withdrawAction} className="mt-4">
                  <input type="hidden" name="id" value={active.id} />
                  <ConfirmButton message="Withdraw your application?" className="k-btn-light k-btn-sm">Withdraw</ConfirmButton>
                </form>
              )}
              <Link href="/student/applications" className="mt-3 block text-sm font-bold underline">Track all applications →</Link>
            </>
          ) : (
            <>
              <p className="font-display text-xl font-bold">{e.eligible ? "You’re eligible 🎯" : "Not eligible yet"}</p>
              <ul className="mt-3 space-y-2">
                {e.checks.map((c) => (
                  <li key={c.label} className="flex items-center gap-2 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-sm">
                    {c.ok ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-red-600" />}
                    <span className="flex-1 font-semibold">{c.label}</span>
                    <span className="text-xs font-bold text-neutral-500">you: {c.yours}</span>
                  </li>
                ))}
              </ul>
              {!e.open && <p className="mt-3 text-sm font-bold">Applications are closed.</p>}
              {e.canApply ? (
                <form action={applyAction} className="mt-4">
                  <input type="hidden" name="driveId" value={d.id} />
                  <SubmitButton className="k-btn-dark w-full py-3" pendingText="Applying…">Apply now →</SubmitButton>
                  <p className="mt-2 text-center text-xs font-semibold text-neutral-600">Closes {formatDate(d.deadline)}</p>
                </form>
              ) : (
                e.failed.some((f) => f.label.startsWith("Campus OS")) && (
                  <Link href="/student/platforms" className="k-btn-dark k-btn-sm mt-4">Earn more points →</Link>
                )
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
