import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Globe, Phone, Mail } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ctcLabel, formatDate, timeAgo } from "@/lib/utils";
import { pipelineSummary } from "@/lib/admin-drives";
import { PageHeader, StatusBadge, StatCard, EmptyState, Avatar } from "@/components/pro/ui";
import { ConfirmButton, SubmitButton } from "@/components/common";
import { Credentials } from "@/components/admin/Credentials";
import { PipelineSteps } from "@/components/admin/PipelineSteps";
import { approveCompany, rejectCompany, resetCompanyPassword, toggleCompanyActive } from "@/app/actions/admin";

export default async function CompanyDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ approved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { approved } = await searchParams;
  const co = await db.company.findUnique({
    where: { id },
    include: {
      user: { select: { active: true, lastLoginAt: true } },
      drives: {
        orderBy: { createdAt: "desc" },
        include: {
          rounds: { orderBy: { order: "asc" } },
          applications: { include: { roundResults: { select: { roundId: true, status: true } }, student: { include: { user: { select: { name: true } } } } } },
        },
      },
    },
  });
  if (!co) notFound();
  const allApps = co.drives.flatMap((d) => d.applications.map((a) => ({ ...a, drive: d })));
  const selected = allApps.filter((a) => a.status === "SELECTED");

  return (
    <div>
      <PageHeader
        back={{ href: `/admin/companies?tab=${co.status}`, label: "Companies" }}
        title={co.name}
        description={<span className="flex flex-wrap items-center gap-2">{co.industry ?? "—"} <StatusBadge status={co.status} /> {co.user && !co.user.active && <StatusBadge status="INACTIVE" />}</span>}
        actions={
          co.status === "PENDING" ? (
            <>
              <form action={approveCompany}><input type="hidden" name="id" value={co.id} /><SubmitButton className="p-btn-success">Approve & create login</SubmitButton></form>
              <form action={rejectCompany}><input type="hidden" name="id" value={co.id} /><ConfirmButton className="p-btn-danger" message="Reject this request?">Reject</ConfirmButton></form>
            </>
          ) : co.status === "APPROVED" ? (
            <>
              <form action={resetCompanyPassword}><input type="hidden" name="id" value={co.id} /><ConfirmButton className="p-btn-outline" message="Generate a new password? The old one stops working.">Reset password</ConfirmButton></form>
              <form action={toggleCompanyActive}><input type="hidden" name="id" value={co.id} /><ConfirmButton className={co.user?.active ? "p-btn-danger" : "p-btn-success"} message="Change this company's login access?">{co.user?.active ? "Deactivate login" : "Activate login"}</ConfirmButton></form>
            </>
          ) : null
        }
      />

      {approved && co.status === "APPROVED" && (
        <div className="mb-5 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={18} />
          <div>
            <p className="font-medium text-emerald-800">{co.name} is approved.</p>
            <p className="text-sm text-emerald-800/80">Share these credentials with {co.contactName}. They can sign in at /login and change the password from their settings.</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="p-card-pad">
          <p className="p-h2">Contact</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-2"><Avatar name={co.contactName} size={24} hue={210} /> {co.contactName}</li>
            <li className="flex items-center gap-2 text-sb-text"><Mail size={14} /> {co.contactEmail}</li>
            {co.phone && <li className="flex items-center gap-2 text-sb-text"><Phone size={14} /> {co.phone}</li>}
            {co.website && <li className="flex items-center gap-2"><Globe size={14} className="text-sb-text" /> <a href={co.website} target="_blank" rel="noreferrer" className="text-sb-blue hover:underline">{co.website.replace(/^https?:\/\//, "")}</a></li>}
          </ul>
          {co.description && <p className="mt-3 border-t border-sb-line pt-3 text-sm text-sb-text">{co.description}</p>}
          <p className="mt-3 text-xs text-sb-text">Requested {formatDate(co.createdAt)}{co.approvedAt ? ` · approved ${formatDate(co.approvedAt)}` : ""}</p>
        </div>
        <div className="p-card-pad">
          <p className="p-h2">Login credentials</p>
          {co.status === "APPROVED" ? (
            <>
              <p className="mb-3 mt-1 text-xs text-sb-text">Only visible to the placement cell. Last login: {co.user?.lastLoginAt ? timeAgo(co.user.lastLoginAt) : "never"}</p>
              <Credentials email={co.contactEmail} password={co.initialPassword} />
            </>
          ) : (
            <p className="mt-2 text-sm text-sb-text">Credentials are generated when the company is approved.</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Drives" value={co.drives.length} />
          <StatCard label="Applicants" value={allApps.length} tone="purple" />
          <StatCard label="In process" value={allApps.filter((a) => a.status === "IN_PROCESS").length} tone="amber" />
          <StatCard label="Selected" value={selected.length} tone="green" />
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Drives & stage progress</h2>
      {co.drives.length === 0 ? (
        <EmptyState title="No drives yet" description="The company hasn't created any drives." />
      ) : (
        <div className="space-y-4">
          {co.drives.map((d) => {
            const p = pipelineSummary(d.rounds, d.applications, d.status);
            return (
              <div key={d.id} className="p-card p-5">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link href={`/admin/drives/${d.id}`} className="font-semibold hover:text-sb-blue">{d.title}</Link>
                    <p className="text-xs text-sb-text">{d.role} · {ctcLabel(d.ctc, d.jobType)} · {d.location} · deadline {formatDate(d.deadline)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium">Stage: {p.stage}</span>
                    <StatusBadge status={d.status} />
                  </div>
                </div>
                <PipelineSteps steps={p.perRound} applied={p.applied} selected={p.selected} />
              </div>
            );
          })}
        </div>
      )}

      <h2 className="mb-3 mt-8 text-lg font-semibold">Students being hired</h2>
      {selected.length === 0 ? (
        <EmptyState title="No selections yet" />
      ) : (
        <div className="p-card overflow-x-auto">
          <table className="p-table">
            <thead><tr><th>Student</th><th>Roll no.</th><th>Branch</th><th>Drive</th><th>Offer</th><th>Score</th></tr></thead>
            <tbody>
              {selected.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/admin/students/${a.studentId}`} className="flex items-center gap-2 font-medium hover:text-sb-blue"><Avatar name={a.student.user.name} hue={a.student.avatarHue} size={26} />{a.student.user.name}</Link></td>
                  <td className="font-mono text-xs">{a.student.rollNo}</td>
                  <td>{a.student.branch} {a.student.batch}</td>
                  <td>{a.drive.title}</td>
                  <td className="font-medium text-emerald-700">{ctcLabel(a.offerCtc ?? a.drive.ctc, a.drive.jobType)}</td>
                  <td className="tabular-nums">{Math.round(a.totalScore)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
