import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ctcLabel, formatDate } from "@/lib/utils";
import { pipelineSummary } from "@/lib/admin-drives";
import { PageHeader, StatusBadge, StatCard, Avatar, EmptyState } from "@/components/pro/ui";
import { SubmitButton } from "@/components/common";
import { PipelineSteps } from "@/components/admin/PipelineSteps";
import { setDriveStatus } from "@/app/actions/admin";

const ORDER: Record<string, number> = { SELECTED: 0, IN_PROCESS: 1, APPLIED: 2, REJECTED: 3, WITHDRAWN: 4 };

export default async function DriveDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filter?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { filter } = await searchParams;
  const d = await db.drive.findUnique({
    where: { id },
    include: {
      company: true,
      rounds: { orderBy: { order: "asc" } },
      applications: { include: { student: { include: { user: { select: { name: true } } } }, roundResults: true, currentRound: true } },
    },
  });
  if (!d) notFound();
  const p = pipelineSummary(d.rounds, d.applications, d.status);
  const apps = d.applications
    .filter((a) => !filter || a.status === filter || a.currentRoundId === filter)
    .sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || b.totalScore - a.totalScore);

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/drives", label: "Drives" }}
        title={d.title}
        description={
          <span>
            <Link href={`/admin/companies/${d.companyId}`} className="font-medium text-sb-ink hover:text-sb-blue">{d.company.name}</Link> · {d.role} · {ctcLabel(d.ctc, d.jobType)} · {d.location}
          </span>
        }
        actions={
          <>
            <StatusBadge status={d.status} />
            {(["OPEN", "CLOSED", "COMPLETED"] as const)
              .filter((s) => s !== d.status)
              .map((s) => (
                <form key={s} action={setDriveStatus}>
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="status" value={s} />
                  <SubmitButton className="p-btn-outline p-btn-sm">{s === "OPEN" ? "Reopen" : s === "CLOSED" ? "Close applications" : "Mark completed"}</SubmitButton>
                </form>
              ))}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Applicants" value={p.total} />
        <StatCard label="In process" value={p.inProcess} tone="purple" />
        <StatCard label="Selected" value={`${p.selected} / ${d.openings}`} hint="selected / openings" tone="green" />
        <StatCard label="Rejected" value={p.rejected} tone="rose" />
        <StatCard label="Current stage" value={<span className="text-base">{p.stage}</span>} tone="amber" />
      </div>

      <div className="mt-4 p-card-pad">
        <p className="mb-3 p-h2">Pipeline</p>
        <PipelineSteps steps={p.perRound.map((r) => ({ ...r, type: d.rounds.find((x) => x.id === r.id)?.type }))} applied={p.applied} selected={p.selected} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad">
          <p className="p-h2">Eligibility</p>
          <ul className="mt-2 space-y-1 text-sm text-sb-text">
            <li>Min CGPA: <b className="text-sb-ink">{d.minCgpa}</b></li>
            <li>Max backlogs: <b className="text-sb-ink">{d.maxBacklogs}</b></li>
            <li>Branches: <b className="text-sb-ink">{d.branches.length ? d.branches.join(", ") : "All"}</b></li>
            <li>Batches: <b className="text-sb-ink">{d.batches.length ? d.batches.join(", ") : "All"}</b></li>
            <li>Min Campus OS points: <b className="text-sb-ink">{d.minPoints}</b></li>
            <li>Deadline: <b className="text-sb-ink">{formatDate(d.deadline)}</b></li>
          </ul>
        </div>
        <div className="p-card-pad xl:col-span-2">
          <p className="p-h2">Rounds</p>
          <ol className="mt-2 space-y-2">
            {d.rounds.map((r) => (
              <li key={r.id} className="flex items-center gap-3 text-sm">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-neutral-100 text-xs font-medium">{r.order}</span>
                <span className="flex-1 font-medium">{r.name}</span>
                <span className="text-xs text-sb-text">max {r.maxScore}{r.passScore != null ? ` · pass ${r.passScore}` : ""} · {r.scheduledAt ? formatDate(r.scheduledAt) : "unscheduled"}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-4 p-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sb-line px-5 py-3">
          <p className="p-h2">Applicants</p>
          <div className="flex flex-wrap gap-1 text-xs">
            {[
              { k: "", l: "All" },
              { k: "APPLIED", l: "Applied" },
              { k: "IN_PROCESS", l: "In process" },
              { k: "SELECTED", l: "Selected" },
              { k: "REJECTED", l: "Rejected" },
            ].map((f) => (
              <Link key={f.k} href={`/admin/drives/${d.id}${f.k ? `?filter=${f.k}` : ""}`} className={`rounded-md px-2 py-1 ${(filter ?? "") === f.k ? "bg-sb-ink text-white" : "bg-neutral-100 text-sb-text hover:bg-neutral-200"}`}>{f.l}</Link>
            ))}
          </div>
        </div>
        {apps.length === 0 ? (
          <div className="p-5"><EmptyState title="No applicants in this view" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="p-table">
              <thead>
                <tr>
                  <th>Student</th><th>Branch</th><th>CGPA</th>
                  {d.rounds.map((r) => <th key={r.id} title={r.name}>R{r.order}</th>)}
                  <th>Total</th><th>Current round</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/admin/students/${a.studentId}`} className="flex items-center gap-2 hover:text-sb-blue"><Avatar name={a.student.user.name} hue={a.student.avatarHue} size={26} /><span><span className="block font-medium">{a.student.user.name}</span><span className="block font-mono text-[11px] text-sb-text">{a.student.rollNo}</span></span></Link></td>
                    <td>{a.student.branch}</td>
                    <td className="tabular-nums">{a.student.cgpa.toFixed(2)}</td>
                    {d.rounds.map((r) => {
                      const rr = a.roundResults.find((x) => x.roundId === r.id);
                      return (
                        <td key={r.id} className="tabular-nums">
                          {rr?.score != null ? <span className={rr.status === "FAILED" ? "text-red-600" : rr.status === "CLEARED" ? "text-emerald-700" : ""}>{Math.round(rr.score)}</span> : <span className="text-neutral-300">—</span>}
                        </td>
                      );
                    })}
                    <td className="font-semibold tabular-nums">{a.totalScore ? Math.round(a.totalScore) : "—"}</td>
                    <td className="text-sb-text">{a.status === "SELECTED" ? "Completed" : a.status === "APPLIED" ? "Not started" : a.currentRound?.name ?? "—"}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
