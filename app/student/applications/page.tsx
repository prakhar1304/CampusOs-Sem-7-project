import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { ctcLabel, formatDate } from "@/lib/utils";
import { KEmpty, KHeader, KStat, KStatus } from "@/components/student/ui";

export const metadata = { title: "My applications" };

export default async function ApplicationsPage() {
  const { student } = await requireStudent();
  const apps = await db.application.findMany({
    where: { studentId: student.id },
    include: { drive: { include: { company: true, rounds: { orderBy: { order: "asc" } } } }, roundResults: true },
    orderBy: { updatedAt: "desc" },
  });
  const count = (s: string[]) => apps.filter((a) => s.includes(a.status)).length;

  return (
    <div>
      <KHeader emoji="🧭" title="Application" highlight="tracker" sub="Where you stand in every hiring process — updated the moment recruiters evaluate you." />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KStat label="Applied" value={count(["APPLIED", "IN_PROCESS", "SELECTED", "REJECTED"])} color="bg-k-sky" />
        <KStat label="In process" value={count(["IN_PROCESS"])} color="bg-k-yellow" />
        <KStat label="Offers" value={count(["SELECTED"])} color="bg-k-mint" />
        <KStat label="Not selected" value={count(["REJECTED"])} color="bg-k-pink" />
      </div>
      {apps.length === 0 ? (
        <KEmpty emoji="📭" title="No applications yet" text="Find a drive you’re eligible for and apply in one click." action={<Link href="/student/openings" className="k-btn-dark k-btn-sm">Browse openings</Link>} />
      ) : (
        <div className="space-y-5">
          {apps.map((a) => {
            const rounds = a.drive.rounds;
            return (
              <div key={a.id} className={`k-card p-5 ${a.status === "WITHDRAWN" ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-ink font-display text-xl font-bold text-white" style={{ background: a.drive.company.logoColor }}>{a.drive.company.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/student/openings/${a.drive.id}`} className="font-display text-xl font-bold hover:underline">{a.drive.title}</Link>
                    <p className="text-sm font-semibold text-neutral-600">{a.drive.company.name} · {ctcLabel(a.drive.ctc, a.drive.jobType)} · applied {formatDate(a.appliedAt)}</p>
                  </div>
                  <KStatus status={a.status} />
                </div>
                {/* stepper */}
                <div className="mt-5 overflow-x-auto pb-1">
                  <div className="flex min-w-max items-start">
                    {[{ id: "applied", name: "Applied", order: 0 } as any, ...rounds, { id: "offer", name: "Offer", order: rounds.length + 1 }].map((r, i, arr) => {
                      const res = a.roundResults.find((x) => x.roundId === r.id);
                      let state: "done" | "current" | "failed" | "todo" = "todo";
                      if (r.id === "applied") state = "done";
                      else if (r.id === "offer") state = a.status === "SELECTED" ? "done" : "todo";
                      else if (res?.status === "CLEARED") state = "done";
                      else if (res?.status === "FAILED") state = "failed";
                      else if (a.currentRoundId === r.id && a.status === "IN_PROCESS") state = "current";
                      else if (a.status === "SELECTED") state = "done";
                      const dot = { done: "bg-emerald-400", current: "bg-k-yellow animate-pulse", failed: "bg-red-400", todo: "bg-white" }[state];
                      return (
                        <div key={r.id} className="flex items-start">
                          <div className="flex w-28 flex-col items-center text-center">
                            <span className={`grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-ink text-xs font-bold ${dot}`}>{state === "done" ? "✓" : state === "failed" ? "✗" : i}</span>
                            <p className="mt-1.5 text-xs font-bold leading-tight">{r.name}</p>
                            {res?.score != null && <p className="text-[11px] font-semibold text-neutral-500">{res.score}/{r.maxScore}</p>}
                            {state === "current" && <p className="text-[11px] font-bold text-amber-700">in progress</p>}
                          </div>
                          {i < arr.length - 1 && <div className={`mt-4 h-[2px] w-10 ${state === "done" ? "bg-emerald-400" : "bg-neutral-300"}`} />}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {a.status === "SELECTED" && <p className="mt-3 rounded-2xl border-[1.5px] border-ink bg-k-mint px-4 py-2 font-display font-bold">🎉 Congratulations! Offer: {ctcLabel(a.offerCtc ?? a.drive.ctc, a.drive.jobType)}</p>}
                {a.roundResults.some((r) => r.remarks) && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-bold">Recruiter feedback</summary>
                    <ul className="mt-2 space-y-1 text-sm">
                      {a.roundResults
                        .filter((r) => r.remarks)
                        .map((r) => (
                          <li key={r.id}>
                            <b>{rounds.find((x) => x.id === r.roundId)?.name}:</b> {r.remarks}
                          </li>
                        ))}
                    </ul>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
