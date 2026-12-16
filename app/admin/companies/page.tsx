import Link from "next/link";
import { Plus, Globe } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/utils";
import { PageHeader, Tabs, StatusBadge, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/common";
import { Credentials } from "@/components/admin/Credentials";
import { approveCompany, rejectCompany, addCompanyAction, resetCompanyPassword, toggleCompanyActive } from "@/app/actions/admin";

export const metadata = { title: "Companies" };

function Logo({ name, color }: { name: string; color: string }) {
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white" style={{ background: color }}>{name.slice(0, 2).toUpperCase()}</span>;
}

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ tab?: string; error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = ["PENDING", "APPROVED", "REJECTED"].includes(sp.tab ?? "") ? sp.tab! : "APPROVED";
  const [counts, companies] = await Promise.all([
    db.company.groupBy({ by: ["status"], _count: true }),
    db.company.findMany({
      where: { status: tab },
      orderBy: tab === "PENDING" ? { createdAt: "asc" } : { name: "asc" },
      include: {
        user: { select: { active: true, lastLoginAt: true } },
        drives: { select: { id: true, status: true, _count: { select: { applications: true } }, applications: { where: { status: "SELECTED" }, select: { id: true } } } },
      },
    }),
  ]);
  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;

  return (
    <div>
      <PageHeader title="Companies" description="Approve recruiters, share their login and track their hiring progress." />
      {sp.error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">Could not approve: {sp.error}</p>}
      <Tabs
        active={tab}
        tabs={[
          { key: "PENDING", label: "Pending requests", count: c("PENDING"), href: "/admin/companies?tab=PENDING" },
          { key: "APPROVED", label: "Approved", count: c("APPROVED"), href: "/admin/companies?tab=APPROVED" },
          { key: "REJECTED", label: "Rejected", count: c("REJECTED"), href: "/admin/companies?tab=REJECTED" },
        ]}
      />

      {tab === "APPROVED" && (
        <details className="p-card group mb-5">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-medium">
            <Plus size={16} className="text-sb-heading" /> Add & approve a company directly
            <span className="ml-auto text-xs text-sb-text group-open:hidden">Expand</span>
          </summary>
          <ActionForm action={addCompanyAction} resetOnSuccess className="grid gap-3 border-t border-sb-line p-5 sm:grid-cols-3">
            <div><label className="p-label">Company name</label><input name="name" required className="p-input" /></div>
            <div><label className="p-label">Industry</label><input name="industry" className="p-input" /></div>
            <div><label className="p-label">Website</label><input name="website" type="url" className="p-input" placeholder="https://" /></div>
            <div><label className="p-label">Contact person</label><input name="contactName" required className="p-input" /></div>
            <div><label className="p-label">Login email</label><input name="contactEmail" type="email" required className="p-input" /></div>
            <div><label className="p-label">Phone</label><input name="phone" className="p-input" /></div>
            <div className="sm:col-span-3"><label className="p-label">Notes / roles</label><input name="description" className="p-input" /></div>
            <div className="sm:col-span-3"><SubmitButton className="p-btn-primary">Create & generate login</SubmitButton></div>
          </ActionForm>
        </details>
      )}

      {companies.length === 0 ? (
        <EmptyState title={tab === "PENDING" ? "No pending requests" : `No ${tab.toLowerCase()} companies`} description={tab === "PENDING" ? "Recruiters can request access from the public /partners page." : undefined} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {companies.map((co) => {
            const applicants = co.drives.reduce((s, d) => s + d._count.applications, 0);
            const selected = co.drives.reduce((s, d) => s + d.applications.length, 0);
            return (
              <div key={co.id} className="p-card p-5">
                <div className="flex items-start gap-3">
                  <Logo name={co.name} color={co.logoColor} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/companies/${co.id}`} className="font-semibold hover:text-sb-blue">{co.name}</Link>
                      <StatusBadge status={co.status} />
                      {co.status === "APPROVED" && co.user && !co.user.active && <StatusBadge status="INACTIVE" />}
                    </div>
                    <p className="text-xs text-sb-text">{co.industry ?? "—"} · {co.contactName} · {co.contactEmail}</p>
                    {co.website && <a href={co.website} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs text-sb-blue hover:underline"><Globe size={11} /> {co.website.replace(/^https?:\/\//, "")}</a>}
                  </div>
                  <span className="text-xs text-sb-text">{tab === "PENDING" ? `requested ${timeAgo(co.createdAt)}` : formatDate(co.approvedAt ?? co.createdAt)}</span>
                </div>
                {co.description && <p className="mt-3 text-sm text-sb-text">{co.description}</p>}

                {tab === "PENDING" && (
                  <div className="mt-4 flex gap-2 border-t border-sb-line pt-4">
                    <form action={approveCompany}>
                      <input type="hidden" name="id" value={co.id} />
                      <SubmitButton className="p-btn-success" pendingText="Approving…">Approve & create login</SubmitButton>
                    </form>
                    <form action={rejectCompany}>
                      <input type="hidden" name="id" value={co.id} />
                      <ConfirmButton className="p-btn-danger" message={`Reject ${co.name}'s request?`}>Reject</ConfirmButton>
                    </form>
                  </div>
                )}

                {tab === "APPROVED" && (
                  <>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-neutral-50 py-2"><p className="text-lg font-semibold">{co.drives.length}</p><p className="text-[11px] text-sb-text">Drives</p></div>
                      <div className="rounded-lg bg-neutral-50 py-2"><p className="text-lg font-semibold">{applicants}</p><p className="text-[11px] text-sb-text">Applicants</p></div>
                      <div className="rounded-lg bg-emerald-50 py-2"><p className="text-lg font-semibold text-emerald-700">{selected}</p><p className="text-[11px] text-sb-text">Selected</p></div>
                    </div>
                    <div className="mt-3"><Credentials email={co.contactEmail} password={co.initialPassword} compact /></div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link href={`/admin/companies/${co.id}`} className="p-btn-outline p-btn-sm">View progress</Link>
                      <form action={resetCompanyPassword}>
                        <input type="hidden" name="id" value={co.id} />
                        <ConfirmButton className="p-btn-ghost p-btn-sm" message={`Generate a new password for ${co.name}? The old one stops working.`}>Reset password</ConfirmButton>
                      </form>
                      <form action={toggleCompanyActive}>
                        <input type="hidden" name="id" value={co.id} />
                        <ConfirmButton className="p-btn-ghost p-btn-sm" message={co.user?.active ? `Deactivate ${co.name}'s login?` : `Reactivate ${co.name}'s login?`}>{co.user?.active ? "Deactivate" : "Activate"}</ConfirmButton>
                      </form>
                      <span className="ml-auto text-[11px] text-sb-text">Last login: {co.user?.lastLoginAt ? timeAgo(co.user.lastLoginAt) : "never"}</span>
                    </div>
                  </>
                )}

                {tab === "REJECTED" && (
                  <div className="mt-4 border-t border-sb-line pt-4">
                    <form action={approveCompany}>
                      <input type="hidden" name="id" value={co.id} />
                      <SubmitButton className="p-btn-outline p-btn-sm">Approve anyway</SubmitButton>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
