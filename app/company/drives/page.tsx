import Link from "next/link";
import { Plus, MapPin, CalendarClock } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatusBadge, EmptyState, Tabs } from "@/components/pro/ui";
import { ctcLabel, formatDate } from "@/lib/utils";

export const metadata = { title: "Drives" };

export default async function DrivesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { company } = await requireCompany();
  const sp = await searchParams;
  const filter = ["OPEN", "CLOSED", "COMPLETED"].includes(sp.status ?? "") ? sp.status! : "ALL";
  const all = await db.drive.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
    include: { rounds: { orderBy: { order: "asc" } }, applications: { select: { status: true, currentRoundId: true } } },
  });
  const drives = filter === "ALL" ? all : all.filter((d) => d.status === filter);
  const count = (s: string) => all.filter((d) => d.status === s).length;

  return (
    <div>
      <PageHeader
        title="Drives & pipeline"
        description="Each drive has its own rounds. Open a drive to evaluate candidates in table or pipeline view."
        actions={
          <Link href="/company/drives/new" className="p-btn-primary">
            <Plus size={16} /> New drive
          </Link>
        }
      />
      <Tabs
        active={filter}
        tabs={[
          { key: "ALL", label: "All", href: "/company/drives", count: all.length },
          { key: "OPEN", label: "Open", href: "/company/drives?status=OPEN", count: count("OPEN") },
          { key: "CLOSED", label: "Evaluating", href: "/company/drives?status=CLOSED", count: count("CLOSED") },
          { key: "COMPLETED", label: "Completed", href: "/company/drives?status=COMPLETED", count: count("COMPLETED") },
        ]}
      />
      {drives.length === 0 ? (
        <EmptyState title="No drives here" description="Create a drive to start receiving applications from eligible students." action={<Link href="/company/drives/new" className="p-btn-primary">Create a drive</Link>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {drives.map((d) => {
            const total = d.applications.length;
            const stageCounts = d.rounds.map((r) => d.applications.filter((a) => a.status === "IN_PROCESS" && a.currentRoundId === r.id).length);
            const active = d.rounds.map((r, i) => ({ r, c: stageCounts[i] })).filter((x) => x.c > 0);
            const stage = d.applications.every((a) => a.status === "APPLIED")
              ? total
                ? "Accepting applications"
                : "No applicants yet"
              : active.length
                ? `In ${active.map((x) => x.r.name).join(", ")}`
                : "Evaluation complete";
            return (
              <Link key={d.id} href={`/company/drives/${d.id}`} className="p-card-pad block transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{d.title}</p>
                    <p className="text-sm text-sb-text">{d.role}</p>
                  </div>
                  <StatusBadge status={d.status} label={d.status === "CLOSED" ? "Evaluating" : undefined} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sb-text">
                  <span className="font-medium text-sb-ink">{ctcLabel(d.ctc, d.jobType)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} /> {d.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarClock size={12} /> Apply by {formatDate(d.deadline)}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  {d.rounds.map((r, i) => (
                    <div key={r.id} className="flex-1" title={`${r.name}: ${stageCounts[i]} in this round`}>
                      <div className={`h-1.5 rounded-full ${stageCounts[i] ? "bg-sb-heading" : "bg-neutral-200"}`} />
                      <p className="mt-1 truncate text-[10px] text-sb-text">{r.name}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 border-t border-sb-line pt-3 text-center">
                  {[
                    ["Applicants", total],
                    ["In process", d.applications.filter((a) => a.status === "IN_PROCESS").length],
                    ["Selected", d.applications.filter((a) => a.status === "SELECTED").length],
                    ["Openings", d.openings],
                  ].map(([l, v]) => (
                    <div key={l as string}>
                      <p className="text-lg font-semibold">{v}</p>
                      <p className="text-[11px] text-sb-text">{l}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-sb-text">Stage: {stage}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
