import Link from "next/link";
import { Briefcase, Users, Timer, Award, IndianRupee, Plus, CalendarDays } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatCard, StatusBadge, EmptyState, Avatar } from "@/components/pro/ui";
import { SimpleBar } from "@/components/charts";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata = { title: "Recruiter dashboard" };

export default async function CompanyDashboard() {
  const { company } = await requireCompany();
  const drives = await db.drive.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
    include: {
      rounds: { orderBy: { order: "asc" }, include: { results: { select: { applicationId: true } } } },
      applications: { select: { id: true, status: true, currentRoundId: true, offerCtc: true } },
    },
  });

  const apps = drives.flatMap((d) => d.applications);
  const selected = apps.filter((a) => a.status === "SELECTED");
  const offers = selected.filter((a) => a.offerCtc != null);
  const fullTimeOffers = drives.filter((d) => d.jobType === "FULL_TIME").flatMap((d) => d.applications.filter((a) => a.status === "SELECTED"));
  const avgCtc = fullTimeOffers.length ? fullTimeOffers.reduce((s, a) => s + (a.offerCtc ?? 0), 0) / fullTimeOffers.length : 0;

  const byDrive = drives.map((d) => ({
    drive: d.title.length > 22 ? d.title.slice(0, 21) + "…" : d.title,
    Applied: d.applications.filter((a) => a.status === "APPLIED").length,
    "In process": d.applications.filter((a) => a.status === "IN_PROCESS").length,
    Selected: d.applications.filter((a) => a.status === "SELECTED").length,
    Rejected: d.applications.filter((a) => a.status === "REJECTED").length,
  }));

  const funnels = drives
    .filter((d) => d.applications.length)
    .slice(0, 4)
    .map((d) => {
      const total = d.applications.length;
      const stages = [{ name: "Applied", count: total }];
      for (const r of d.rounds) {
        const reached = new Set(r.results.map((x) => x.applicationId));
        d.applications.forEach((a) => a.currentRoundId === r.id && reached.add(a.id));
        // candidates already past this round also count as having reached it
        const later = d.rounds.filter((x) => x.order > r.order).map((x) => x.id);
        d.applications.forEach((a) => (a.status === "SELECTED" || (a.currentRoundId && later.includes(a.currentRoundId))) && reached.add(a.id));
        stages.push({ name: r.name, count: reached.size });
      }
      stages.push({ name: "Selected", count: d.applications.filter((a) => a.status === "SELECTED").length });
      return { id: d.id, title: d.title, total, stages };
    });

  const upcoming = await db.round.findMany({
    where: { drive: { companyId: company.id }, scheduledAt: { gte: new Date(Date.now() - 86400000) } },
    orderBy: { scheduledAt: "asc" },
    take: 6,
    include: { drive: { select: { id: true, title: true } }, _count: { select: { currentApps: true } } },
  });
  const recent = await db.application.findMany({
    where: { drive: { companyId: company.id } },
    orderBy: { appliedAt: "desc" },
    take: 8,
    include: { student: { include: { user: { select: { name: true } } } }, drive: { select: { id: true, title: true } } },
  });

  return (
    <div>
      <PageHeader
        title={`Welcome, ${company.name}`}
        description="Track your campus drives, evaluate candidates round by round and make offers."
        actions={
          <Link href="/company/drives/new" className="p-btn-primary">
            <Plus size={16} /> New drive
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Active drives" value={drives.filter((d) => d.status === "OPEN").length} hint={`${drives.length} total`} icon={<Briefcase size={16} />} />
        <StatCard label="Total applicants" value={apps.length} icon={<Users size={16} />} tone="purple" />
        <StatCard label="In process" value={apps.filter((a) => a.status === "IN_PROCESS").length} hint={`${apps.filter((a) => a.status === "APPLIED").length} awaiting start`} icon={<Timer size={16} />} tone="amber" />
        <StatCard label="Selected" value={selected.length} hint={`${offers.length} offers made`} icon={<Award size={16} />} tone="green" />
        <StatCard label="Avg. full-time CTC" value={avgCtc ? `₹${avgCtc.toFixed(1)} LPA` : "—"} icon={<IndianRupee size={16} />} tone="rose" />
      </div>

      {drives.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No drives yet"
            description="Create your first campus drive, define your rounds (assessment, QA test, AI round, interviews) and eligible students will be notified instantly."
            action={
              <Link href="/company/drives/new" className="p-btn-primary">
                Create a drive
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <div className="p-card-pad">
              <h2 className="p-h2">Applicants by drive</h2>
              <p className="p-muted">Where every candidate currently stands.</p>
              <div className="mt-4">
                <SimpleBar
                  data={byDrive}
                  x="drive"
                  stacked
                  height={260}
                  bars={[
                    { key: "Applied", color: "#60a5fa" },
                    { key: "In process", color: "#6c5ce7" },
                    { key: "Selected", color: "#00b370" },
                    { key: "Rejected", color: "#fca5a5" },
                  ]}
                />
              </div>
            </div>
            <div className="p-card-pad">
              <h2 className="p-h2">Hiring funnels</h2>
              <div className="mt-4 space-y-5">
                {funnels.map((f) => (
                  <Link key={f.id} href={`/company/drives/${f.id}`} className="block rounded-lg p-1 hover:bg-neutral-50">
                    <p className="text-sm font-medium">{f.title}</p>
                    <div className="mt-2 space-y-1">
                      {f.stages.map((s, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className="w-32 shrink-0 truncate text-sb-text">{s.name}</span>
                          <div className="h-4 flex-1 overflow-hidden rounded bg-neutral-100">
                            <div className="h-full rounded bg-gradient-to-r from-sb-heading to-sky-400" style={{ width: `${f.total ? (s.count / f.total) * 100 : 0}%` }} />
                          </div>
                          <span className="w-7 text-right font-medium">{s.count}</span>
                        </div>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <div className="p-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="p-h2">Upcoming rounds</h2>
                <CalendarDays size={16} className="text-sb-text" />
              </div>
              {upcoming.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-sb-text">No rounds scheduled. Add dates to your rounds from the drive editor.</p>
              ) : (
                <table className="p-table">
                  <tbody>
                    {upcoming.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <p className="font-medium">{r.name}</p>
                          <Link href={`/company/drives/${r.drive.id}`} className="text-xs text-sb-text hover:underline">
                            {r.drive.title}
                          </Link>
                        </td>
                        <td className="text-sm">{formatDate(r.scheduledAt, { weekday: "short", day: "numeric", month: "short" })}</td>
                        <td className="text-right text-xs text-sb-text">{r._count.currentApps} candidates</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="p-card overflow-hidden">
              <div className="px-5 py-4">
                <h2 className="p-h2">Recent applicants</h2>
              </div>
              {recent.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-sb-text">No applications yet.</p>
              ) : (
                <table className="p-table">
                  <tbody>
                    {recent.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Link href={`/company/talent/${a.studentId}`} className="flex items-center gap-2.5">
                            <Avatar name={a.student.user.name} hue={a.student.avatarHue} size={30} />
                            <div>
                              <p className="font-medium hover:underline">{a.student.user.name}</p>
                              <p className="text-xs text-sb-text">
                                {a.student.branch} · CGPA {a.student.cgpa.toFixed(2)} · {a.student.points} pts
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="text-xs">
                          <Link href={`/company/drives/${a.drive.id}`} className="hover:underline">
                            {a.drive.title}
                          </Link>
                          <p className="text-sb-text">{timeAgo(a.appliedAt)}</p>
                        </td>
                        <td className="text-right">
                          <StatusBadge status={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </>
      )}
    </div>
  );
}
