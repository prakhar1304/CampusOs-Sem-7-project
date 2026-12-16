import Link from "next/link";
import { MapPin, CalendarClock, Users } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkEligibility } from "@/lib/eligibility";
import { ctcLabel, formatDate } from "@/lib/utils";
import { KEmpty, KHeader, KStatus, KTabs } from "@/components/student/ui";

export const metadata = { title: "Openings" };

const JOB: Record<string, string> = { FULL_TIME: "Full-time", INTERNSHIP: "Internship", INTERNSHIP_PPO: "Internship + PPO" };

export default async function OpeningsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { student } = await requireStudent();
  const tab = (await searchParams).tab ?? "eligible";
  const drives = await db.drive.findMany({
    include: { company: true, rounds: { orderBy: { order: "asc" } }, applications: { where: { studentId: student.id } }, _count: { select: { applications: true } } },
    orderBy: [{ status: "asc" }, { deadline: "asc" }],
  });
  const rows = drives.map((d) => ({ d, e: checkEligibility(student, d), app: d.applications.find((a) => a.status !== "WITHDRAWN") }));
  const open = rows.filter((r) => r.e.open);
  const lists: Record<string, typeof rows> = {
    eligible: open.filter((r) => r.e.eligible && !r.app),
    all: open,
    applied: rows.filter((r) => r.app),
    closed: rows.filter((r) => !r.e.open),
  };
  const list = lists[tab] ?? lists.eligible;

  return (
    <div>
      <KHeader emoji="💼" title="Campus" highlight="openings" sub="Every drive on campus — with an instant eligibility check." />
      <KTabs
        active={tab}
        tabs={[
          { key: "eligible", label: "Eligible for you", href: "/student/openings", count: lists.eligible.length },
          { key: "all", label: "All open", href: "/student/openings?tab=all", count: lists.all.length },
          { key: "applied", label: "Applied", href: "/student/openings?tab=applied", count: lists.applied.length },
          { key: "closed", label: "Closed", href: "/student/openings?tab=closed", count: lists.closed.length },
        ]}
      />
      {list.length === 0 ? (
        <KEmpty emoji="🔭" title="Nothing here right now" text={tab === "eligible" ? "Check “All open” to see what you need to become eligible." : "Check back soon — new drives get announced via notifications."} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {list.map(({ d, e, app }) => (
            <Link key={d.id} href={`/student/openings/${d.id}`} className="k-card k-card-hover flex flex-col p-5">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-[1.5px] border-ink font-display text-xl font-bold text-white" style={{ background: d.company.logoColor }}>
                  {d.company.name[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-neutral-600">{d.company.name}</p>
                  <p className="font-display text-xl font-bold leading-tight">{d.title}</p>
                </div>
                <span className="k-chip shrink-0 bg-k-lemon font-display text-sm">{ctcLabel(d.ctc, d.jobType)}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-neutral-600">
                <span className="flex items-center gap-1"><MapPin size={13} /> {d.location}</span>
                <span className="flex items-center gap-1"><CalendarClock size={13} /> {e.open ? `Apply by ${formatDate(d.deadline)}` : `Closed ${formatDate(d.deadline)}`}</span>
                <span className="flex items-center gap-1"><Users size={13} /> {d._count.applications} applied</span>
                <span>{JOB[d.jobType] ?? d.jobType}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {d.rounds.map((r, i) => (
                  <span key={r.id} className="k-chip bg-white text-[11px]">{i + 1}. {r.name}</span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-dashed border-neutral-300 pt-3">
                {app ? (
                  <KStatus status={app.status} label={`Applied · ${app.status.replace("_", " ").toLowerCase()}`} />
                ) : e.eligible ? (
                  <span className="k-chip bg-k-mint">✓ You’re eligible</span>
                ) : (
                  <span className="k-chip bg-red-100">✗ Not eligible: {e.failed.map((f) => f.label.split(/[≥≤:]/)[0].trim()).join(", ")}</span>
                )}
                <span className="text-sm font-bold">View →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
