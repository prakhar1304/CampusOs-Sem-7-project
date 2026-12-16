import Link from "next/link";
import { Users, GraduationCap, Building2, Briefcase, IndianRupee, BadgeCheck, RefreshCw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { TIERS, tierFor } from "@/lib/points";
import { BRANCHES, formatDateTime, timeAgo } from "@/lib/utils";
import { PageHeader, StatCard, StatusBadge, Avatar } from "@/components/pro/ui";
import { SimpleBar, Donut, CHART_COLORS } from "@/components/charts";

export const metadata = { title: "Admin overview" };

export default async function AdminOverview() {
  await requireAdmin();
  const [students, companies, openDrives, pendingAch, selectedApps, appsByStatus, recentApps, recentStudents, top, settings] = await Promise.all([
    db.studentProfile.findMany({ where: { user: { active: true } }, select: { id: true, branch: true, placed: true, points: true } }),
    db.company.count({ where: { status: "APPROVED" } }),
    db.drive.count({ where: { status: "OPEN" } }),
    db.achievement.count({ where: { status: "PENDING" } }),
    db.application.findMany({ where: { status: "SELECTED" }, select: { offerCtc: true, drive: { select: { ctc: true, jobType: true } } } }),
    db.application.groupBy({ by: ["status"], _count: true }),
    db.application.findMany({ orderBy: { updatedAt: "desc" }, take: 6, include: { student: { include: { user: { select: { name: true } } } }, drive: { include: { company: { select: { name: true } } } } } }),
    db.studentProfile.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { user: { select: { name: true } } } }),
    db.studentProfile.findMany({ where: { user: { active: true } }, orderBy: { points: "desc" }, take: 10, include: { user: { select: { name: true } } } }),
    getSettings(),
  ]);

  const placed = students.filter((s) => s.placed).length;
  const fullTime = selectedApps.filter((a) => a.drive.jobType === "FULL_TIME").map((a) => a.offerCtc ?? a.drive.ctc);
  const avgCtc = fullTime.length ? fullTime.reduce((a, b) => a + b, 0) / fullTime.length : 0;
  const maxCtc = fullTime.length ? Math.max(...fullTime) : 0;

  const byBranch = BRANCHES.map((b) => {
    const inB = students.filter((s) => s.branch === b);
    return { branch: b, Students: inB.length, Placed: inB.filter((s) => s.placed).length };
  }).filter((r) => r.Students > 0);

  const tiers = TIERS.map((t) => ({ name: `${t.emoji} ${t.name}`, value: students.filter((s) => tierFor(s.points).name === t.name).length }));
  const count = (s: string) => appsByStatus.find((a) => a.status === s)?._count ?? 0;
  const funnel = [
    { stage: "Applied", Candidates: count("APPLIED") + count("IN_PROCESS") + count("SELECTED") + count("REJECTED") },
    { stage: "In process", Candidates: count("IN_PROCESS") + count("SELECTED") },
    { stage: "Selected", Candidates: count("SELECTED") },
    { stage: "Rejected", Candidates: count("REJECTED") },
  ];

  return (
    <div>
      <PageHeader title="Placement overview" description="Live snapshot of students, recruiters and drives." actions={<Link href="/admin/settings" className="p-btn-outline"><RefreshCw size={14} /> Sync settings</Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Active students" value={students.length} icon={<Users size={16} />} />
        <StatCard label="Placed" value={`${students.length ? Math.round((placed / students.length) * 100) : 0}%`} hint={`${placed} students`} icon={<GraduationCap size={16} />} tone="green" />
        <StatCard label="Approved companies" value={companies} icon={<Building2 size={16} />} tone="purple" />
        <StatCard label="Open drives" value={openDrives} icon={<Briefcase size={16} />} tone="amber" />
        <StatCard label="Avg / highest CTC" value={avgCtc ? `₹${avgCtc.toFixed(1)} L` : "—"} hint={maxCtc ? `Highest ₹${maxCtc} LPA` : "No full-time offers yet"} icon={<IndianRupee size={16} />} tone="green" />
        <StatCard label="Pending verifications" value={pendingAch} hint={<Link href="/admin/verifications" className="text-sb-blue hover:underline">Review queue →</Link>} icon={<BadgeCheck size={16} />} tone="rose" />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad xl:col-span-2">
          <p className="p-h2">Placements by branch</p>
          <p className="p-muted mb-3">Active students vs. students with at least one offer</p>
          <SimpleBar data={byBranch} x="branch" bars={[{ key: "Students", color: "#cbd5e1" }, { key: "Placed", color: "#1d5ed8" }]} />
        </div>
        <div className="p-card-pad">
          <p className="p-h2">Tier distribution</p>
          <p className="p-muted mb-1">Students by Campus OS points tier</p>
          <Donut data={tiers} height={200} colors={TIERS.map((t) => t.color)} />
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
            {tiers.map((t, i) => (
              <span key={t.name} className="flex items-center gap-1.5 text-sb-text">
                <span className="h-2 w-2 rounded-full" style={{ background: TIERS[i].color }} /> {t.name} · {t.value}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad">
          <p className="p-h2">Hiring funnel</p>
          <p className="p-muted mb-3">All drives combined</p>
          <SimpleBar data={funnel} x="stage" bars={[{ key: "Candidates", color: CHART_COLORS[4] }]} height={220} />
        </div>
        <div className="p-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-sb-line px-5 py-4">
            <p className="p-h2">Top 10 leaderboard</p>
            <Link href="/admin/students?sort=points" className="text-xs font-medium text-sb-blue hover:underline">All students →</Link>
          </div>
          <table className="p-table">
            <thead>
              <tr><th>#</th><th>Student</th><th>Branch</th><th>Tier</th><th className="text-right">Points</th></tr>
            </thead>
            <tbody>
              {top.map((s, i) => {
                const t = tierFor(s.points);
                return (
                  <tr key={s.id}>
                    <td className="w-10 font-medium text-sb-text">{i + 1}</td>
                    <td>
                      <Link href={`/admin/students/${s.id}`} className="flex items-center gap-2.5 hover:text-sb-blue">
                        <Avatar name={s.user.name} hue={s.avatarHue} size={28} />
                        <span className="font-medium">{s.user.name}</span>
                        <span className="text-xs text-sb-text">{s.rollNo}</span>
                      </Link>
                    </td>
                    <td>{s.branch} · {s.batch}</td>
                    <td><span className="text-xs" style={{ color: t.color }}>{t.emoji} {t.name}</span></td>
                    <td className="text-right font-semibold tabular-nums">{s.points.toLocaleString("en-IN")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="p-card xl:col-span-2">
          <p className="border-b border-sb-line px-5 py-4 p-h2">Recent application activity</p>
          <ul className="divide-y divide-sb-line">
            {recentApps.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <Avatar name={a.student.user.name} hue={a.student.avatarHue} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate"><span className="font-medium">{a.student.user.name}</span> <span className="text-sb-text">·</span> {a.drive.company.name} — {a.drive.title}</p>
                  <p className="text-xs text-sb-text">{timeAgo(a.updatedAt)}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <div className="p-card-pad">
            <p className="p-h2">Platform sync</p>
            <p className="mt-2 text-sm">Schedule: <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">{settings.syncCron}</code> {settings.syncEnabled === "true" ? <StatusBadge status="ACTIVE" /> : <StatusBadge status="INACTIVE" label="Off" />}</p>
            <p className="mt-1 text-sm text-sb-text">Last run: {settings.lastSyncAt ? formatDateTime(settings.lastSyncAt) : "not yet"}</p>
            {settings.lastSyncSummary && <p className="mt-1 text-xs text-sb-text">{settings.lastSyncSummary}</p>}
            <Link href="/admin/settings" className="mt-3 inline-block text-xs font-medium text-sb-blue hover:underline">Manage sync →</Link>
          </div>
          <div className="p-card-pad">
            <p className="p-h2">New registrations</p>
            <ul className="mt-2 space-y-2">
              {recentStudents.map((s) => (
                <li key={s.id} className="flex items-center gap-2 text-sm">
                  <Avatar name={s.user.name} hue={s.avatarHue} size={24} />
                  <Link href={`/admin/students/${s.id}`} className="flex-1 truncate hover:text-sb-blue">{s.user.name}</Link>
                  <span className="text-xs text-sb-text">{timeAgo(s.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
