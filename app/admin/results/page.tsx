import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRANCHES, formatDate } from "@/lib/utils";
import { PageHeader, StatusBadge, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton } from "@/components/common";
import { createResultSetAction } from "@/app/actions/admin";

export const metadata = { title: "Results" };

const EXAM_TYPES: Record<string, string> = { SEMESTER: "End semester", INTERNAL: "Internal assessment", ASSESSMENT: "Placement assessment" };

export default async function ResultsPage() {
  await requireAdmin();
  const sets = await db.resultSet.findMany({ orderBy: { createdAt: "desc" }, include: { entries: { select: { status: true, sgpa: true } } } });
  const year = new Date().getFullYear();

  return (
    <div>
      <PageHeader title="Evaluate & release results" description="Enter marks, review, then publish — students are notified the moment results go live." />

      <details className="p-card group mb-5">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-medium">
          <Plus size={16} className="text-sb-heading" /> New result sheet
          <span className="ml-auto text-xs text-sb-text group-open:hidden">Expand</span>
        </summary>
        <ActionForm action={createResultSetAction} className="grid gap-3 border-t border-sb-line p-5 sm:grid-cols-4">
          <div className="sm:col-span-2"><label className="p-label">Title</label><input name="title" required className="p-input" placeholder="Semester VII — End Semester Examination (Dec 2026)" /></div>
          <div>
            <label className="p-label">Exam type</label>
            <select name="examType" className="p-input">{Object.entries(EXAM_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </div>
          <div><label className="p-label">Semester</label><input name="semester" type="number" min={1} max={8} defaultValue={7} className="p-input" /></div>
          <div><label className="p-label">Batch</label><input name="batch" type="number" defaultValue={year + 1} className="p-input" /></div>
          <div>
            <label className="p-label">Branch (optional)</label>
            <select name="branch" className="p-input" defaultValue=""><option value="">All branches</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
          </div>
          <div><label className="p-label">Max marks / subject</label><input name="maxMarks" type="number" defaultValue={100} className="p-input" /></div>
          <div className="sm:col-span-4"><label className="p-label">Subjects (comma separated)</label><input name="subjects" required className="p-input" placeholder="Software Testing, Information Security, Data Mining, Internet & Web Technology" /></div>
          <div className="sm:col-span-4"><SubmitButton className="p-btn-primary">Create & enter marks</SubmitButton></div>
        </ActionForm>
      </details>

      {sets.length === 0 ? (
        <EmptyState title="No result sheets yet" description="Create one above to start entering marks." />
      ) : (
        <div className="p-card overflow-x-auto">
          <table className="p-table">
            <thead><tr><th>Result sheet</th><th>Type</th><th>Scope</th><th>Subjects</th><th>Entries</th><th>Pass %</th><th>Status</th></tr></thead>
            <tbody>
              {sets.map((r) => {
                const pass = r.entries.filter((e) => e.status === "PASS").length;
                return (
                  <tr key={r.id}>
                    <td><Link href={`/admin/results/${r.id}`} className="font-medium hover:text-sb-blue">{r.title}</Link><p className="text-xs text-sb-text">Created {formatDate(r.createdAt)}</p></td>
                    <td className="text-sb-text">{EXAM_TYPES[r.examType] ?? r.examType}</td>
                    <td>Sem {r.semester} · {r.batch ?? "All batches"} · {r.branch ?? "All branches"}</td>
                    <td className="text-sb-text">{r.subjects.length}</td>
                    <td className="tabular-nums">{r.entries.length}</td>
                    <td className="tabular-nums">{r.entries.length ? `${Math.round((pass / r.entries.length) * 100)}%` : "—"}</td>
                    <td>{r.published ? <span className="flex flex-col"><StatusBadge status="PUBLISHED" /><span className="mt-0.5 text-[11px] text-sb-text">{formatDate(r.publishedAt)}</span></span> : <StatusBadge status="DRAFT" />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
