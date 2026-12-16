import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, RefreshCw, KeyRound } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { POINT_RULES, rankOf, tierFor, type Breakdown } from "@/lib/points";
import { PLATFORMS, headline, type PlatformKey } from "@/lib/platforms";
import { BRANCHES, BRANCH_NAMES, formatDate, formatDateTime, ctcLabel } from "@/lib/utils";
import { PageHeader, StatusBadge, Avatar, StatCard } from "@/components/pro/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/common";
import { SimpleBar, TrendArea } from "@/components/charts";
import { AchievementReview } from "@/components/admin/AchievementReview";
import { updateStudentAction, toggleStudentActive, resetStudentPasswordAction, syncStudentNowAction } from "@/app/actions/admin";

export default async function StudentDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const s = await db.studentProfile.findUnique({
    where: { id },
    include: {
      user: true,
      platforms: { orderBy: { platform: "asc" } },
      achievements: { orderBy: [{ status: "asc" }, { date: "desc" }] },
      applications: { orderBy: { appliedAt: "desc" }, include: { drive: { include: { company: true } }, currentRound: true } },
      results: { include: { resultSet: true }, orderBy: { resultSet: { createdAt: "desc" } } },
      snapshots: { orderBy: { date: "asc" }, take: 60 },
    },
  });
  if (!s) notFound();
  const [overall, inBatch] = await Promise.all([rankOf(s.id, s.points), rankOf(s.id, s.points, { batch: s.batch })]);
  const tier = tierFor(s.points);
  const b = (s.pointsBreakdown ?? {}) as Partial<Breakdown>;
  const breakdownData = POINT_RULES.map((r) => ({ source: r.label, Points: (b as any)[r.key] ?? 0 }));
  const trend = s.snapshots.map((x) => ({ day: formatDate(x.date, { day: "numeric", month: "short" }), Points: x.points }));

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/students", label: "Students" }}
        title={s.user.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {s.user.email} · <span className="font-mono">{s.rollNo}</span> · {s.branch} {s.batch}
            {!s.user.active && <StatusBadge status="INACTIVE" />}
            {s.placed && <StatusBadge status="SELECTED" label="Placed" />}
          </span>
        }
        actions={
          <>
            <ActionForm action={syncStudentNowAction} className="flex flex-col items-end">
              <input type="hidden" name="id" value={s.id} />
              <SubmitButton className="p-btn-outline" pendingText="Syncing…"><RefreshCw size={14} /> Sync platforms</SubmitButton>
            </ActionForm>
            <form action={toggleStudentActive}>
              <input type="hidden" name="id" value={s.id} />
              <ConfirmButton className={s.user.active ? "p-btn-danger" : "p-btn-success"} message={s.user.active ? "Deactivate this student? They won't be able to log in." : "Reactivate this student?"}>
                {s.user.active ? "Deactivate" : "Activate"}
              </ConfirmButton>
            </form>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Campus OS points" value={s.points.toLocaleString("en-IN")} hint={<span style={{ color: tier.color }}>{tier.emoji} {tier.name} · Level {tier.level}</span>} />
        <StatCard label="College rank" value={s.user.active ? `#${overall.rank}` : "—"} hint={`of ${overall.total} · top ${100 - overall.percentile}%`} tone="purple" />
        <StatCard label={`Batch ${s.batch} rank`} value={s.user.active ? `#${inBatch.rank}` : "—"} hint={`of ${inBatch.total}`} tone="amber" />
        <StatCard label="CGPA / backlogs" value={`${s.cgpa.toFixed(2)} / ${s.backlogs}`} hint={`Last sync: ${s.lastSyncedAt ? formatDateTime(s.lastSyncedAt) : "never"}`} tone="green" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad xl:col-span-2">
          <p className="p-h2">Academic record & student ID</p>
          <ActionForm action={updateStudentAction} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="id" value={s.id} />
            <div className="sm:col-span-2"><label className="p-label">Full name</label><input name="name" defaultValue={s.user.name} className="p-input" /></div>
            <div><label className="p-label">Roll no. / Student ID</label><input name="rollNo" defaultValue={s.rollNo} className="p-input font-mono uppercase" required /></div>
            <div><label className="p-label">Enrollment no.</label><input name="enrollmentNo" defaultValue={s.enrollmentNo ?? ""} className="p-input" /></div>
            <div>
              <label className="p-label">Branch</label>
              <select name="branch" defaultValue={s.branch} className="p-input">{BRANCHES.map((x) => <option key={x} value={x}>{x} — {BRANCH_NAMES[x]}</option>)}</select>
            </div>
            <div><label className="p-label">Batch</label><input name="batch" type="number" defaultValue={s.batch} className="p-input" /></div>
            <div><label className="p-label">Semester</label><input name="semester" type="number" min={1} max={8} defaultValue={s.semester} className="p-input" /></div>
            <div><label className="p-label">Section</label><input name="section" defaultValue={s.section ?? ""} className="p-input" /></div>
            <div><label className="p-label">Phone</label><input name="phone" defaultValue={s.phone ?? ""} className="p-input" /></div>
            <div><label className="p-label">CGPA</label><input name="cgpa" type="number" step="0.01" min={0} max={10} defaultValue={s.cgpa} className="p-input" /></div>
            <div><label className="p-label">Active backlogs</label><input name="backlogs" type="number" min={0} defaultValue={s.backlogs} className="p-input" /></div>
            <div className="flex items-end sm:col-span-3"><SubmitButton className="p-btn-primary">Save record</SubmitButton></div>
          </ActionForm>
        </div>
        <div className="space-y-4">
          <div className="p-card-pad">
            <p className="p-h2">Account</p>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-sb-text">Joined</dt><dd>{formatDate(s.user.createdAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-sb-text">Last login</dt><dd>{formatDateTime(s.user.lastLoginAt)}</dd></div>
              <div className="flex justify-between"><dt className="text-sb-text">Streak</dt><dd>{s.streakDays} days</dd></div>
              {s.linkedinUrl && <div className="flex justify-between"><dt className="text-sb-text">LinkedIn</dt><dd><a href={s.linkedinUrl} target="_blank" rel="noreferrer" className="text-sb-blue hover:underline">Profile</a></dd></div>}
              {s.resumeUrl && <div className="flex justify-between"><dt className="text-sb-text">Resume</dt><dd><a href={s.resumeUrl} target="_blank" rel="noreferrer" className="text-sb-blue hover:underline">Open</a></dd></div>}
            </dl>
            <ActionForm action={resetStudentPasswordAction} className="mt-4 border-t border-sb-line pt-4">
              <input type="hidden" name="id" value={s.id} />
              <SubmitButton className="p-btn-outline w-full" pendingText="Generating…"><KeyRound size={14} /> Reset password</SubmitButton>
            </ActionForm>
          </div>
          <div className="p-card-pad">
            <p className="p-h2">Points trend</p>
            {trend.length > 1 ? <TrendArea data={trend} x="day" y="Points" height={150} /> : <p className="mt-2 text-sm text-sb-text">Not enough history yet.</p>}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="p-card-pad">
          <p className="p-h2">Points breakdown</p>
          <p className="p-muted mb-2">Total {s.points.toLocaleString("en-IN")} points</p>
          <SimpleBar data={breakdownData} x="source" bars={[{ key: "Points", color: "#1d5ed8" }]} horizontal height={320} />
        </div>
        <div className="p-card-pad">
          <p className="p-h2">Connected platforms</p>
          {s.platforms.length === 0 ? (
            <p className="mt-3 text-sm text-sb-text">No platforms connected yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-sb-line">
              {s.platforms.map((p) => {
                const meta = PLATFORMS[p.platform as PlatformKey];
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="h-8 w-1.5 rounded-full" style={{ background: meta?.color ?? "#999" }} />
                    <div className="min-w-[140px] flex-1">
                      <p className="text-sm font-medium">{meta?.name ?? p.platform}</p>
                      <a href={meta?.url(p.username)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-sb-blue hover:underline">@{p.username} <ExternalLink size={11} /></a>
                    </div>
                    <div className="flex gap-4">
                      {headline(p.platform, p.stats).map((h) => (
                        <div key={h.label} className="text-right">
                          <p className="text-sm font-semibold tabular-nums">{h.value}</p>
                          <p className="text-[11px] text-sb-text">{h.label}</p>
                        </div>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 p-card">
        <p className="border-b border-sb-line px-5 py-4 p-h2">Applications</p>
        {s.applications.length === 0 ? (
          <p className="px-5 py-6 text-sm text-sb-text">No applications yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="p-table">
              <thead><tr><th>Company</th><th>Drive</th><th>CTC</th><th>Current round</th><th>Score</th><th>Applied</th><th>Status</th></tr></thead>
              <tbody>
                {s.applications.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/admin/companies/${a.drive.companyId}`} className="font-medium hover:text-sb-blue">{a.drive.company.name}</Link></td>
                    <td><Link href={`/admin/drives/${a.driveId}`} className="hover:text-sb-blue">{a.drive.title}</Link></td>
                    <td>{ctcLabel(a.offerCtc ?? a.drive.ctc, a.drive.jobType)}</td>
                    <td className="text-sb-text">{a.status === "SELECTED" ? "Completed" : a.currentRound?.name ?? "Not started"}</td>
                    <td className="tabular-nums">{a.totalScore ? Math.round(a.totalScore) : "—"}</td>
                    <td className="text-sb-text">{formatDate(a.appliedAt)}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div>
          <p className="mb-3 p-h2">Achievements ({s.achievements.length})</p>
          <div className="space-y-3">
            {s.achievements.length === 0 && <p className="p-card px-5 py-6 text-sm text-sb-text">No achievements submitted.</p>}
            {s.achievements.map((a) => <AchievementReview key={a.id} a={a} />)}
          </div>
        </div>
        <div>
          <p className="mb-3 p-h2">Results</p>
          <div className="space-y-3">
            {s.results.length === 0 && <p className="p-card px-5 py-6 text-sm text-sb-text">No results recorded.</p>}
            {s.results.map((r) => {
              const marks = (r.marks ?? {}) as Record<string, number>;
              return (
                <div key={r.id} className="p-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/admin/results/${r.resultSetId}`} className="font-medium hover:text-sb-blue">{r.resultSet.title}</Link>
                    <div className="flex gap-1.5">
                      <StatusBadge status={r.status} />
                      <StatusBadge status={r.resultSet.published ? "PUBLISHED" : "DRAFT"} />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {Object.entries(marks).map(([k, v]) => (
                      <span key={k} className="text-sb-text">{k}: <b className="text-sb-ink">{v}</b>/{r.resultSet.maxMarks}</span>
                    ))}
                    {r.sgpa != null && <span className="font-medium">SGPA {r.sgpa.toFixed(2)}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-2 text-xs text-sb-text">
        <Avatar name={s.user.name} hue={s.avatarHue} size={20} /> Profile created {formatDate(s.createdAt)}
      </div>
    </div>
  );
}
