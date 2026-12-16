import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ctcLabel, formatDate } from "@/lib/utils";
import { pipelineSummary } from "@/lib/admin-drives";
import { PageHeader, StatusBadge, EmptyState, Tabs } from "@/components/pro/ui";

export const metadata = { title: "Drives" };

export default async function DrivesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status } = await searchParams;
  const active = ["OPEN", "CLOSED", "COMPLETED"].includes(status ?? "") ? status! : "ALL";
  const where: Prisma.DriveWhereInput = active === "ALL" ? {} : { status: active };
  const [drives, counts] = await Promise.all([
    db.drive.findMany({
      where,
      orderBy: [{ status: "asc" }, { deadline: "desc" }],
      include: { company: { select: { name: true, logoColor: true } }, rounds: { orderBy: { order: "asc" } }, applications: { select: { status: true, currentRoundId: true, roundResults: { select: { roundId: true, status: true } } } } },
    }),
    db.drive.groupBy({ by: ["status"], _count: true }),
  ]);
  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;

  return (
    <div>
      <PageHeader title="Drives" description="Every recruitment drive across all companies, with live stage progress." />
      <Tabs
        active={active}
        tabs={[
          { key: "ALL", label: "All", count: counts.reduce((s, x) => s + x._count, 0), href: "/admin/drives" },
          { key: "OPEN", label: "Open", count: c("OPEN"), href: "/admin/drives?status=OPEN" },
          { key: "CLOSED", label: "In process / closed", count: c("CLOSED"), href: "/admin/drives?status=CLOSED" },
          { key: "COMPLETED", label: "Completed", count: c("COMPLETED"), href: "/admin/drives?status=COMPLETED" },
        ]}
      />
      {drives.length === 0 ? (
        <EmptyState title="No drives here yet" />
      ) : (
        <div className="p-card overflow-x-auto">
          <table className="p-table">
            <thead><tr><th>Drive</th><th>Company</th><th>Package</th><th>Deadline</th><th>Applicants</th><th>Current stage</th><th>Selected</th><th>Status</th></tr></thead>
            <tbody>
              {drives.map((d) => {
                const p = pipelineSummary(d.rounds, d.applications, d.status);
                return (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/admin/drives/${d.id}`} className="font-medium hover:text-sb-blue">{d.title}</Link>
                      <p className="text-xs text-sb-text">{d.rounds.length} rounds · {d.location}</p>
                    </td>
                    <td>
                      <Link href={`/admin/companies/${d.companyId}`} className="flex items-center gap-2 hover:text-sb-blue">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.company.logoColor }} /> {d.company.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{ctcLabel(d.ctc, d.jobType)}</td>
                    <td className="whitespace-nowrap text-sb-text">{formatDate(d.deadline)}</td>
                    <td className="tabular-nums">{p.total}</td>
                    <td className="text-sm">{p.stage}</td>
                    <td className="font-medium tabular-nums text-emerald-700">{p.selected}</td>
                    <td><StatusBadge status={d.status} /></td>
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
