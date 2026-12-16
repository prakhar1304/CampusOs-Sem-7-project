import { notFound } from "next/navigation";
import { Send, EyeOff, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHeader, StatusBadge, StatCard, Avatar, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/common";
import { SimpleBar } from "@/components/charts";
import { saveResultEntriesAction, importResultsCsvAction, togglePublishResult, deleteResultSet } from "@/app/actions/admin";

export default async function ResultSetPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const rs = await db.resultSet.findUnique({ where: { id }, include: { entries: true } });
  if (!rs) notFound();
  const students = await db.studentProfile.findMany({
    where: { OR: [{ id: { in: rs.entries.map((e) => e.studentId) } }, { ...(rs.batch ? { batch: rs.batch } : {}), ...(rs.branch ? { branch: rs.branch } : {}), user: { active: true } }] },
    orderBy: [{ branch: "asc" }, { rollNo: "asc" }],
    include: { user: { select: { name: true } } },
  });
  const byStudent = new Map(rs.entries.map((e) => [e.studentId, e]));
  const entries = rs.entries;
  const pass = entries.filter((e) => e.status === "PASS").length;
  const sgpas = entries.map((e) => e.sgpa).filter((x): x is number => x != null);
  const subjectAvg = rs.subjects.map((sub) => {
    const vals = entries.map((e) => (e.marks as Record<string, number>)[sub]).filter((v) => typeof v === "number");
    return { subject: sub.length > 18 ? sub.slice(0, 17) + "…" : sub, Average: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0 };
  });

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/results", label: "Results" }}
        title={rs.title}
        description={<span className="flex flex-wrap items-center gap-2">Semester {rs.semester} · {rs.batch ?? "All batches"} · {rs.branch ?? "All branches"} · max {rs.maxMarks} per subject {rs.published ? <StatusBadge status="PUBLISHED" /> : <StatusBadge status="DRAFT" />}</span>}
        actions={
          <>
            <form action={togglePublishResult}>
              <input type="hidden" name="id" value={rs.id} />
              {rs.published ? (
                <ConfirmButton className="p-btn-outline" message="Unpublish? Students will no longer see these results."><EyeOff size={14} /> Unpublish</ConfirmButton>
              ) : (
                <ConfirmButton className="p-btn-blue" message={`Publish and notify ${entries.length} students?`}><Send size={14} /> Publish & notify</ConfirmButton>
              )}
            </form>
            <form action={deleteResultSet}>
              <input type="hidden" name="id" value={rs.id} />
              <ConfirmButton className="p-btn-ghost" message="Delete this result sheet and all its marks? This cannot be undone."><Trash2 size={14} /></ConfirmButton>
            </form>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Entries" value={`${entries.length} / ${students.length}`} hint="students with marks" />
        <StatCard label="Pass rate" value={entries.length ? `${Math.round((pass / entries.length) * 100)}%` : "—"} hint={`${entries.length - pass} failed`} tone="green" />
        <StatCard label="Average SGPA" value={sgpas.length ? (sgpas.reduce((a, b) => a + b, 0) / sgpas.length).toFixed(2) : "—"} tone="purple" />
        <StatCard label="Published" value={rs.published ? formatDate(rs.publishedAt) : "Not yet"} tone="amber" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad xl:col-span-2">
          <p className="p-h2">Average marks per subject</p>
          <SimpleBar data={subjectAvg} x="subject" bars={[{ key: "Average", color: "#1d5ed8" }]} height={220} />
        </div>
        <div className="p-card-pad">
          <p className="p-h2">Import from CSV</p>
          <p className="mt-1 text-xs text-sb-text">One row per student: <code className="rounded bg-neutral-100 px-1">rollNo,{rs.subjects.map((_, i) => `s${i + 1}`).join(",")},sgpa</code> (sgpa optional). Subject order: {rs.subjects.join(", ")}.</p>
          <ActionForm action={importResultsCsvAction} resetOnSuccess className="mt-3 space-y-2">
            <input type="hidden" name="resultSetId" value={rs.id} />
            <textarea name="csv" rows={5} className="p-input font-mono text-xs" placeholder={`RCET23CSE001,${rs.subjects.map(() => Math.round(rs.maxMarks * 0.8)).join(",")}`} />
            <SubmitButton className="p-btn-primary p-btn-sm" pendingText="Importing…">Import rows</SubmitButton>
          </ActionForm>
        </div>
      </div>

      <div className="mt-4 p-card">
        <div className="border-b border-sb-line px-5 py-3">
          <p className="p-h2">Marks entry</p>
          <p className="text-xs text-sb-text">Leave SGPA blank to auto-calculate (semester exams). Status auto-sets to FAIL if any subject is below 33%. Clear a row to remove it.</p>
        </div>
        {students.length === 0 ? (
          <div className="p-5"><EmptyState title="No students in this batch/branch" /></div>
        ) : (
          <ActionForm action={saveResultEntriesAction}>
            <input type="hidden" name="resultSetId" value={rs.id} />
            <div className="max-h-[70vh] overflow-auto scrollbar-thin">
              <table className="p-table">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th>Student</th>
                    {rs.subjects.map((s) => <th key={s} className="min-w-[90px]" title={s}>{s.length > 14 ? s.slice(0, 13) + "…" : s}</th>)}
                    <th>SGPA</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const e = byStudent.get(s.id);
                    const marks = (e?.marks ?? {}) as Record<string, number>;
                    return (
                      <tr key={s.id}>
                        <td className="min-w-[200px]">
                          <input type="hidden" name="studentId" value={s.id} />
                          <span className="flex items-center gap-2">
                            <Avatar name={s.user.name} hue={s.avatarHue} size={24} />
                            <span><span className="block text-sm font-medium">{s.user.name}</span><span className="block font-mono text-[11px] text-sb-text">{s.rollNo} · {s.branch}</span></span>
                          </span>
                        </td>
                        {rs.subjects.map((sub, i) => (
                          <td key={sub} className="py-2">
                            <input name={`m_${s.id}_${i}`} type="number" min={0} max={rs.maxMarks} step="0.5" defaultValue={marks[sub] ?? ""} className="p-input w-20 px-2 py-1 text-right tabular-nums" />
                          </td>
                        ))}
                        <td className="py-2"><input name={`sgpa_${s.id}`} type="number" min={0} max={10} step="0.01" defaultValue={e?.sgpa ?? ""} className="p-input w-20 px-2 py-1 text-right tabular-nums" /></td>
                        <td className="py-2">
                          <select name={`status_${s.id}`} defaultValue={e?.status ?? ""} className="p-input w-24 px-2 py-1">
                            <option value="">Auto</option>
                            <option value="PASS">Pass</option>
                            <option value="FAIL">Fail</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-sb-line px-5 py-3">
              <span className="text-xs text-sb-text">{students.length} students</span>
              <SubmitButton className="p-btn-primary" pendingText="Saving…">Save all marks</SubmitButton>
            </div>
          </ActionForm>
        )}
      </div>
    </div>
  );
}
