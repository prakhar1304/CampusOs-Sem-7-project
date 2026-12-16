import Link from "next/link";
import { Download, UserPlus, Upload } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAllowedDomains } from "@/lib/settings";
import { BRANCHES, BRANCH_NAMES } from "@/lib/utils";
import { tierFor } from "@/lib/points";
import { PageHeader, StatusBadge, Avatar, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton } from "@/components/common";
import { addStudentAction, importStudentsAction } from "@/app/actions/admin";

export const metadata = { title: "Students" };

type SP = { q?: string; branch?: string; batch?: string; placed?: string; status?: string; sort?: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const domains = await getAllowedDomains();

  const where: Prisma.StudentProfileWhereInput = {};
  if (sp.q) {
    const q = sp.q.trim();
    where.OR = [
      { user: { name: { contains: q, mode: "insensitive" } } },
      { user: { email: { contains: q, mode: "insensitive" } } },
      { rollNo: { contains: q, mode: "insensitive" } },
    ];
  }
  if (sp.branch) where.branch = sp.branch;
  if (sp.batch) where.batch = Number(sp.batch);
  if (sp.placed === "yes") where.placed = true;
  if (sp.placed === "no") where.placed = false;
  if (sp.status === "active") where.user = { ...(where.user as object), active: true };
  if (sp.status === "inactive") where.user = { ...(where.user as object), active: false };

  const orderBy: Prisma.StudentProfileOrderByWithRelationInput =
    sp.sort === "cgpa" ? { cgpa: "desc" } : sp.sort === "name" ? { user: { name: "asc" } } : sp.sort === "roll" ? { rollNo: "asc" } : sp.sort === "recent" ? { createdAt: "desc" } : { points: "desc" };

  const [rows, ranking, batches, total] = await Promise.all([
    db.studentProfile.findMany({ where, orderBy, take: 500, include: { user: { select: { name: true, email: true, active: true } }, _count: { select: { platforms: true } } } }),
    db.studentProfile.findMany({ where: { user: { active: true } }, select: { id: true, points: true }, orderBy: { points: "desc" } }),
    db.studentProfile.findMany({ distinct: ["batch"], select: { batch: true }, orderBy: { batch: "asc" } }),
    db.studentProfile.count(),
  ]);
  const rankMap = new Map<string, number>();
  ranking.forEach((r, i) => rankMap.set(r.id, i > 0 && ranking[i - 1].points === r.points ? rankMap.get(ranking[i - 1].id)! : i + 1));

  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  const year = new Date().getFullYear();

  return (
    <div>
      <PageHeader
        title="Students"
        description={`${total} registered · manage student IDs, academics and accounts`}
        actions={
          <a href={`/admin/students/export${qs ? "?" + qs : ""}`} className="p-btn-outline">
            <Download size={14} /> Export CSV
          </a>
        }
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <details className="p-card group">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-medium">
            <UserPlus size={16} className="text-sb-heading" /> Add a student
            <span className="ml-auto text-xs text-sb-text group-open:hidden">Expand</span>
          </summary>
          <ActionForm action={addStudentAction} resetOnSuccess className="grid gap-3 border-t border-sb-line p-5 sm:grid-cols-2">
            <div><label className="p-label">Full name</label><input name="name" required className="p-input" /></div>
            <div><label className="p-label">College email</label><input name="email" type="email" required className="p-input" placeholder={`name@${domains[0]}`} /></div>
            <div><label className="p-label">Roll no. / Student ID</label><input name="rollNo" required className="p-input uppercase" /></div>
            <div>
              <label className="p-label">Branch</label>
              <select name="branch" className="p-input" required defaultValue="CSE">{BRANCHES.map((b) => <option key={b} value={b}>{b} — {BRANCH_NAMES[b]}</option>)}</select>
            </div>
            <div><label className="p-label">Batch (graduation year)</label><input name="batch" type="number" required defaultValue={year + 1} className="p-input" /></div>
            <div><label className="p-label">CGPA</label><input name="cgpa" type="number" step="0.01" min="0" max="10" defaultValue="0" className="p-input" /></div>
            <div className="sm:col-span-2"><label className="p-label">Password (leave blank to auto-generate)</label><input name="password" className="p-input" placeholder="Auto-generate" /></div>
            <div className="sm:col-span-2"><SubmitButton className="p-btn-primary">Create student</SubmitButton></div>
          </ActionForm>
        </details>
        <details className="p-card group">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-medium">
            <Upload size={16} className="text-sb-heading" /> Bulk import (CSV)
            <span className="ml-auto text-xs text-sb-text group-open:hidden">Expand</span>
          </summary>
          <ActionForm action={importStudentsAction} resetOnSuccess className="space-y-3 border-t border-sb-line p-5">
            <p className="text-xs text-sb-text">One student per line: <code className="rounded bg-neutral-100 px-1">name,email,rollNo,branch,batch,cgpa</code>. A header row is ignored. Only {domains.map((d) => "@" + d).join(", ")} emails are accepted.</p>
            <textarea name="csv" rows={5} className="p-input font-mono text-xs" placeholder={`Riya Sen,riya.sen@${domains[0]},RCET23CSE101,CSE,2027,8.4`} />
            <div><label className="p-label">Initial password for imported students</label><input name="password" className="p-input" placeholder="Welcome@123" /></div>
            <SubmitButton className="p-btn-primary" pendingText="Importing…">Import students</SubmitButton>
          </ActionForm>
        </details>
      </div>

      <form className="p-card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1"><label className="p-label">Search</label><input name="q" defaultValue={sp.q} placeholder="Name, email or roll no." className="p-input" /></div>
        <div><label className="p-label">Branch</label><select name="branch" defaultValue={sp.branch ?? ""} className="p-input"><option value="">All</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label className="p-label">Batch</label><select name="batch" defaultValue={sp.batch ?? ""} className="p-input"><option value="">All</option>{batches.map((b) => <option key={b.batch}>{b.batch}</option>)}</select></div>
        <div><label className="p-label">Placement</label><select name="placed" defaultValue={sp.placed ?? ""} className="p-input"><option value="">All</option><option value="yes">Placed</option><option value="no">Not placed</option></select></div>
        <div><label className="p-label">Account</label><select name="status" defaultValue={sp.status ?? ""} className="p-input"><option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
        <div><label className="p-label">Sort</label><select name="sort" defaultValue={sp.sort ?? "points"} className="p-input"><option value="points">Points</option><option value="cgpa">CGPA</option><option value="name">Name</option><option value="roll">Roll no.</option><option value="recent">Newest</option></select></div>
        <button className="p-btn-primary">Apply</button>
        {qs && <Link href="/admin/students" className="p-btn-ghost">Reset</Link>}
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No students match these filters" description="Try clearing the search or filters." />
      ) : (
        <div className="p-card overflow-x-auto">
          <table className="p-table">
            <thead>
              <tr><th>Rank</th><th>Student</th><th>Roll no.</th><th>Branch</th><th>Batch</th><th>CGPA</th><th>Backlogs</th><th>Platforms</th><th className="text-right">Points</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const t = tierFor(s.points);
                return (
                  <tr key={s.id}>
                    <td className="font-medium tabular-nums text-sb-text">{s.user.active ? `#${rankMap.get(s.id) ?? "—"}` : "—"}</td>
                    <td>
                      <Link href={`/admin/students/${s.id}`} className="flex items-center gap-2.5 hover:text-sb-blue">
                        <Avatar name={s.user.name} hue={s.avatarHue} size={30} />
                        <span className="min-w-0">
                          <span className="block font-medium">{s.user.name}</span>
                          <span className="block text-xs text-sb-text">{s.user.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="font-mono text-xs">{s.rollNo}</td>
                    <td>{s.branch}</td>
                    <td>{s.batch}</td>
                    <td className="tabular-nums">{s.cgpa.toFixed(2)}</td>
                    <td className={s.backlogs ? "font-medium text-red-600" : "text-sb-text"}>{s.backlogs}</td>
                    <td className="text-sb-text">{s._count.platforms}</td>
                    <td className="text-right">
                      <span className="font-semibold tabular-nums">{s.points.toLocaleString("en-IN")}</span>
                      <span className="block text-[11px]" style={{ color: t.color }}>{t.emoji} {t.name}</span>
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        {s.placed ? <StatusBadge status="SELECTED" label="Placed" /> : <StatusBadge status="DRAFT" label="Not placed" />}
                        {!s.user.active && <StatusBadge status="INACTIVE" />}
                      </div>
                    </td>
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
