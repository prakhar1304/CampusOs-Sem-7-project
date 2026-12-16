import Link from "next/link";
import { Download } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, Avatar, EmptyState, StatCard } from "@/components/pro/ui";
import { ctcLabel, formatDate } from "@/lib/utils";

export const metadata = { title: "Selected candidates" };

export default async function SelectedPage({ searchParams }: { searchParams: Promise<{ drive?: string }> }) {
  const { company } = await requireCompany();
  const sp = await searchParams;
  const drives = await db.drive.findMany({ where: { companyId: company.id }, select: { id: true, title: true }, orderBy: { createdAt: "desc" } });
  const apps = await db.application.findMany({
    where: { status: "SELECTED", drive: { companyId: company.id }, ...(sp.drive ? { driveId: sp.drive } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { drive: true, student: { include: { user: { select: { name: true, email: true } } } } },
  });
  const ft = apps.filter((a) => a.drive.jobType === "FULL_TIME" && a.offerCtc);
  const avg = ft.length ? ft.reduce((s, a) => s + (a.offerCtc ?? 0), 0) / ft.length : 0;
  const highest = ft.reduce((m, a) => Math.max(m, a.offerCtc ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Selected candidates"
        description="Everyone you've made an offer to across your drives."
        actions={
          <a href={`/company/selected/export${sp.drive ? `?drive=${sp.drive}` : ""}`} className="p-btn-outline">
            <Download size={15} /> Download CSV
          </a>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Offers made" value={apps.length} tone="green" />
        <StatCard label="Avg. full-time CTC" value={avg ? `₹${avg.toFixed(1)} LPA` : "—"} />
        <StatCard label="Highest full-time CTC" value={highest ? `₹${highest} LPA` : "—"} tone="purple" />
      </div>
      <form className="mb-4 flex items-center gap-2" action="/company/selected">
        <select name="drive" defaultValue={sp.drive ?? ""} className="p-input w-auto">
          <option value="">All drives</option>
          {drives.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
        <button className="p-btn-outline p-btn-sm">Filter</button>
      </form>
      {apps.length === 0 ? (
        <EmptyState title="No selections yet" description="Clear candidates through the final round (or use “Select directly”) in a drive's pipeline." />
      ) : (
        <div className="p-card overflow-x-auto scrollbar-thin">
          <table className="p-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Roll no.</th>
                <th>Branch</th>
                <th>CGPA</th>
                <th>Drive</th>
                <th>Offer</th>
                <th>Total score</th>
                <th>Selected on</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/company/talent/${a.studentId}`} className="flex items-center gap-2.5">
                      <Avatar name={a.student.user.name} hue={a.student.avatarHue} size={30} />
                      <div>
                        <p className="font-medium hover:underline">{a.student.user.name}</p>
                        <p className="text-xs text-sb-text">{a.student.user.email}</p>
                      </div>
                    </Link>
                  </td>
                  <td>{a.student.rollNo}</td>
                  <td>{a.student.branch}</td>
                  <td>{a.student.cgpa.toFixed(2)}</td>
                  <td>
                    <Link href={`/company/drives/${a.driveId}`} className="hover:underline">
                      {a.drive.title}
                    </Link>
                  </td>
                  <td className="font-medium">{a.offerCtc != null ? ctcLabel(a.offerCtc, a.drive.jobType) : "—"}</td>
                  <td>{Math.round(a.totalScore * 10) / 10}</td>
                  <td>{formatDate(a.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
