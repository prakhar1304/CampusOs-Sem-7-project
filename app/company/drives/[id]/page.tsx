import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Table2, Columns3, Play, MapPin, CalendarClock, Users, CheckCircle2, XCircle } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatusBadge, Avatar, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/common";
import { PipelineTable, type PipelineRow } from "@/components/company/PipelineTable";
import { EvaluateDialog } from "@/components/company/EvaluateDialog";
import { startProcessAction, evaluateAction, bulkAction, selectDirectAction, rejectAction } from "@/app/actions/company";
import { ctcLabel, formatDate, ROUND_TYPES, cn } from "@/lib/utils";

export const metadata = { title: "Drive pipeline" };

type SP = { view?: string; stage?: string; status?: string; q?: string; created?: string };

export default async function DrivePipelinePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const { company } = await requireCompany();
  const { id } = await params;
  const sp = await searchParams;
  const view = sp.view === "board" ? "board" : "table";

  const drive = await db.drive.findFirst({
    where: { id, companyId: company.id },
    include: {
      rounds: { orderBy: { order: "asc" } },
      applications: {
        orderBy: [{ totalScore: "desc" }, { appliedAt: "asc" }],
        include: { student: { include: { user: { select: { name: true, email: true } } } }, roundResults: true },
      },
    },
  });
  if (!drive) notFound();

  const rounds = drive.rounds.map((r) => ({ id: r.id, name: r.name, order: r.order, maxScore: r.maxScore, passScore: r.passScore }));
  const allRows: PipelineRow[] = drive.applications.map((a) => ({
    id: a.id,
    studentId: a.studentId,
    name: a.student.user.name,
    rollNo: a.student.rollNo,
    branch: a.student.branch,
    cgpa: a.student.cgpa,
    points: a.student.points,
    status: a.status,
    currentRoundId: a.currentRoundId,
    totalScore: a.totalScore,
    results: Object.fromEntries(a.roundResults.map((r) => [r.roundId, { score: r.score, status: r.status, remarks: r.remarks }])),
  }));

  const q = (sp.q ?? "").trim().toLowerCase();
  const rows = allRows.filter((r) => {
    if (q && !r.name.toLowerCase().includes(q) && !r.rollNo.toLowerCase().includes(q)) return false;
    if (sp.status && sp.status !== "ALL" && r.status !== sp.status) return false;
    if (sp.stage && sp.stage !== "ALL" && !(r.currentRoundId === sp.stage && r.status === "IN_PROCESS")) return false;
    return true;
  });

  const applied = allRows.filter((r) => r.status === "APPLIED");
  const counts = {
    total: allRows.length,
    applied: applied.length,
    inProcess: allRows.filter((r) => r.status === "IN_PROCESS").length,
    selected: allRows.filter((r) => r.status === "SELECTED").length,
    rejected: allRows.filter((r) => r.status === "REJECTED").length,
  };
  const last = rounds[rounds.length - 1];
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { view, stage: sp.stage, status: sp.status, q: sp.q, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && v !== "ALL" && p.set(k, v));
    return `/company/drives/${drive.id}?${p.toString()}`;
  };

  return (
    <div>
      <PageHeader
        back={{ href: "/company/drives", label: "Drives" }}
        title={drive.title}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{drive.role}</span>
            <span className="font-medium text-sb-ink">{ctcLabel(drive.ctc, drive.jobType)}</span>
            <span className="flex items-center gap-1">
              <MapPin size={13} /> {drive.location}
            </span>
            <span className="flex items-center gap-1">
              <CalendarClock size={13} /> Apply by {formatDate(drive.deadline)}
            </span>
            <StatusBadge status={drive.status} label={drive.status === "CLOSED" ? "Evaluating" : undefined} />
          </span>
        }
        actions={
          <>
            <Link href={`/company/drives/${drive.id}/edit`} className="p-btn-outline">
              <Pencil size={15} /> Edit drive & rounds
            </Link>
            {applied.length > 0 && rounds.length > 0 && (
              <form action={startProcessAction}>
                <input type="hidden" name="driveId" value={drive.id} />
                <ConfirmButton className="p-btn-primary" message={`Move ${applied.length} applicant(s) into Round 1: ${rounds[0].name}? They will be notified.`}>
                  <Play size={15} /> Start process ({applied.length})
                </ConfirmButton>
              </form>
            )}
          </>
        }
      />

      {sp.created && (
        <p className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          Drive published — {sp.created} eligible student{sp.created === "1" ? " was" : "s were"} notified.
        </p>
      )}

      {/* stage strip */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-card-pad flex items-center gap-3 py-4">
          <Users size={18} className="text-sb-heading" />
          <div>
            <p className="text-xl font-semibold">{counts.total}</p>
            <p className="text-xs text-sb-text">Applicants · {counts.applied} not started</p>
          </div>
        </div>
        <div className="p-card-pad flex items-center gap-3 py-4">
          <Play size={18} className="text-violet-600" />
          <div>
            <p className="text-xl font-semibold">{counts.inProcess}</p>
            <p className="text-xs text-sb-text">In process</p>
          </div>
        </div>
        <div className="p-card-pad flex items-center gap-3 py-4">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <div>
            <p className="text-xl font-semibold">
              {counts.selected} <span className="text-sm font-normal text-sb-text">/ {drive.openings} openings</span>
            </p>
            <p className="text-xs text-sb-text">Selected</p>
          </div>
        </div>
        <div className="p-card-pad flex items-center gap-3 py-4">
          <XCircle size={18} className="text-red-500" />
          <div>
            <p className="text-xl font-semibold">{counts.rejected}</p>
            <p className="text-xs text-sb-text">Not taken forward</p>
          </div>
        </div>
      </div>

      {/* linear round overview */}
      <div className="p-card mb-5 overflow-x-auto px-4 py-4 scrollbar-thin">
        <ol className="flex min-w-max items-center">
          {[{ id: "APPLIED", name: "Applied", sub: "", count: counts.applied }, ...rounds.map((r) => ({ id: r.id, name: r.name, sub: `R${r.order} · ${ROUND_TYPES[drive.rounds.find((x) => x.id === r.id)!.type] ?? ""}`, count: allRows.filter((x) => x.status === "IN_PROCESS" && x.currentRoundId === r.id).length })), { id: "SELECTED", name: "Selected", sub: "", count: counts.selected }].map((s, i, arr) => (
            <li key={s.id} className="flex items-center">
              <Link
                href={s.id === "APPLIED" || s.id === "SELECTED" ? qs({ status: s.id, stage: undefined }) : qs({ stage: s.id, status: undefined })}
                className={cn("rounded-lg border px-3 py-2 text-center hover:bg-neutral-50", sp.stage === s.id || sp.status === s.id ? "border-sb-heading bg-blue-50" : "border-sb-line")}
              >
                <p className="text-lg font-semibold leading-none">{s.count}</p>
                <p className="mt-1 text-xs font-medium">{s.name}</p>
                {s.sub && <p className="text-[10px] text-sb-text">{s.sub}</p>}
              </Link>
              {i < arr.length - 1 && <span className="mx-2 h-px w-8 bg-neutral-300" />}
            </li>
          ))}
        </ol>
      </div>

      {/* toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-sb-line bg-white p-0.5">
          <Link href={qs({ view: "table" })} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm", view === "table" ? "bg-sb-ink text-white" : "text-sb-text hover:text-sb-ink")}>
            <Table2 size={15} /> Table
          </Link>
          <Link href={qs({ view: "board" })} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm", view === "board" ? "bg-sb-ink text-white" : "text-sb-text hover:text-sb-ink")}>
            <Columns3 size={15} /> Pipeline
          </Link>
        </div>
        <form className="flex flex-wrap items-center gap-2" action={`/company/drives/${drive.id}`}>
          <input type="hidden" name="view" value={view} />
          <input name="q" defaultValue={sp.q} placeholder="Search name or roll no." className="p-input w-52 py-1.5" />
          <select name="stage" defaultValue={sp.stage ?? "ALL"} className="p-input w-auto py-1.5">
            <option value="ALL">All rounds</option>
            {rounds.map((r) => (
              <option key={r.id} value={r.id}>
                In R{r.order}: {r.name}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={sp.status ?? "ALL"} className="p-input w-auto py-1.5">
            <option value="ALL">All statuses</option>
            {["APPLIED", "IN_PROCESS", "SELECTED", "REJECTED", "WITHDRAWN"].map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
          <button className="p-btn-outline p-btn-sm">Filter</button>
          {(sp.q || sp.stage || sp.status) && (
            <Link href={`/company/drives/${drive.id}?view=${view}`} className="p-btn-ghost p-btn-sm">
              Clear
            </Link>
          )}
        </form>
      </div>

      {allRows.length === 0 ? (
        <EmptyState title="No applicants yet" description="Eligible students have been notified. Applications will appear here as they come in." />
      ) : view === "table" ? (
        <>
          <PipelineTable rows={rows} rounds={rounds} driveId={drive.id} bulkAction={bulkAction} evaluateAction={evaluateAction} selectDirectAction={selectDirectAction} rejectAction={rejectAction} />
          <div className="p-card-pad mt-5">
            <h2 className="p-h2">Auto-evaluate a round by cut-off</h2>
            <p className="p-muted">Candidates in the chosen round who already have a saved score are cleared if they meet the pass score, otherwise marked not cleared. Candidates without a score are skipped.</p>
            <ActionForm action={bulkAction} className="mt-3 flex flex-wrap items-center gap-2">
              <input type="hidden" name="driveId" value={drive.id} />
              <input type="hidden" name="op" value="AUTO" />
              <select name="roundId" className="p-input w-auto" defaultValue={rounds[0]?.id}>
                {rounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    R{r.order}: {r.name} (cut-off {r.passScore ?? Math.round(r.maxScore / 2)}/{r.maxScore})
                  </option>
                ))}
              </select>
              <SubmitButton className="p-btn-blue" pendingText="Evaluating…">
                Run auto-evaluation
              </SubmitButton>
            </ActionForm>
          </div>
        </>
      ) : (
        <Board rows={rows} rounds={rounds} lastId={last?.id} />
      )}
    </div>
  );
}

function Card({ r, round, isLast }: { r: PipelineRow; round?: { id: string; name: string; order: number; maxScore: number; passScore: number | null }; isLast?: boolean }) {
  const scored = Object.values(r.results).filter((x) => x.score != null);
  return (
    <div className="rounded-lg border border-sb-line bg-white p-3 shadow-sm">
      <div className="flex items-start gap-2">
        <Avatar name={r.name} hue={(r.name.charCodeAt(0) * 37) % 360} size={28} />
        <div className="min-w-0 flex-1">
          <Link href={`/company/talent/${r.studentId}`} className="block truncate text-sm font-medium hover:underline">
            {r.name}
          </Link>
          <p className="text-[11px] text-sb-text">
            {r.branch} · {r.cgpa.toFixed(2)} CGPA · {r.points} pts
          </p>
        </div>
      </div>
      {scored.length > 0 && <p className="mt-2 text-[11px] text-sb-text">Total score: <b className="text-sb-ink">{Math.round(r.totalScore * 10) / 10}</b></p>}
      {round && (r.status === "IN_PROCESS" || r.status === "APPLIED") && (
        <div className="mt-2 flex items-center gap-1.5">
          <EvaluateDialog
            small
            action={evaluateAction}
            applicationId={r.id}
            studentName={r.name}
            roundName={`Round ${round.order}: ${round.name}`}
            maxScore={round.maxScore}
            passScore={round.passScore}
            isLast={isLast ?? false}
            currentScore={r.results[round.id]?.score}
            currentRemarks={r.results[round.id]?.remarks}
          />
          {r.results[round.id]?.score != null && <span className="text-[11px] text-blue-700">Scored {r.results[round.id]!.score}</span>}
          <form action={rejectAction} className="ml-auto">
            <input type="hidden" name="applicationId" value={r.id} />
            <ConfirmButton className="rounded px-1.5 py-0.5 text-[11px] text-red-600 hover:bg-red-50" message={`Reject ${r.name}?`}>
              Reject
            </ConfirmButton>
          </form>
        </div>
      )}
    </div>
  );
}

function Board({ rows, rounds, lastId }: { rows: PipelineRow[]; rounds: { id: string; name: string; order: number; maxScore: number; passScore: number | null }[]; lastId?: string }) {
  const columns = [
    { id: "APPLIED", title: "Applied", items: rows.filter((r) => r.status === "APPLIED"), round: rounds[0], tone: "bg-sky-500" },
    ...rounds.map((rd) => ({ id: rd.id, title: `R${rd.order} · ${rd.name}`, items: rows.filter((r) => r.status === "IN_PROCESS" && r.currentRoundId === rd.id), round: rd, tone: "bg-violet-500" })),
    { id: "SELECTED", title: "Selected", items: rows.filter((r) => r.status === "SELECTED"), round: undefined, tone: "bg-emerald-500" },
  ];
  const rejected = rows.filter((r) => r.status === "REJECTED" || r.status === "WITHDRAWN");
  return (
    <div>
      <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-thin">
        {columns.map((c) => (
          <div key={c.id} className="flex w-72 shrink-0 flex-col rounded-xl border border-sb-line bg-neutral-50">
            <div className="flex items-center gap-2 border-b border-sb-line px-3 py-2.5">
              <span className={cn("h-2 w-2 rounded-full", c.tone)} />
              <p className="flex-1 truncate text-sm font-medium">{c.title}</p>
              <span className="rounded-full bg-white px-2 text-xs ring-1 ring-sb-line">{c.items.length}</span>
            </div>
            <div className="flex max-h-[65vh] flex-col gap-2 overflow-y-auto p-2 scrollbar-thin">
              {c.items.length === 0 && <p className="py-6 text-center text-xs text-sb-text">No candidates</p>}
              {c.items.map((r) => (
                <Card key={r.id} r={r} round={c.round} isLast={c.round?.id === lastId} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <details className="p-card mt-4">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Not taken forward ({rejected.length})</summary>
        <div className="grid gap-2 border-t border-sb-line p-3 sm:grid-cols-2 lg:grid-cols-4">
          {rejected.map((r) => (
            <Card key={r.id} r={r} />
          ))}
          {rejected.length === 0 && <p className="text-sm text-sb-text">Nobody yet.</p>}
        </div>
      </details>
    </div>
  );
}
