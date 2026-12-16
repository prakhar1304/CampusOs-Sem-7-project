import { requireCompany } from "@/lib/auth";
import { updateCompanyProfileAction, changeCompanyPasswordAction } from "@/app/actions/company";
import { ActionForm, SubmitButton } from "@/components/common";
import { PageHeader } from "@/components/pro/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const { company, session } = await requireCompany();
  return (
    <div className="max-w-4xl">
      <PageHeader title="Account" description="Your company profile is visible to students on drive pages." />
      {company.initialPassword && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You're still using the password issued by the placement cell. Please set your own password below.
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="p-card-pad">
          <h2 className="p-h2">Company profile</h2>
          <ActionForm action={updateCompanyProfileAction} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="p-label">Company name</label>
              <input name="name" required defaultValue={company.name} className="p-input" />
            </div>
            <div>
              <label className="p-label">Industry</label>
              <input name="industry" defaultValue={company.industry ?? ""} className="p-input" />
            </div>
            <div>
              <label className="p-label">Website</label>
              <input name="website" type="url" defaultValue={company.website ?? ""} className="p-input" placeholder="https://" />
            </div>
            <div>
              <label className="p-label">Contact person</label>
              <input name="contactName" defaultValue={company.contactName} className="p-input" />
            </div>
            <div>
              <label className="p-label">Phone</label>
              <input name="phone" defaultValue={company.phone ?? ""} className="p-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="p-label">About the company</label>
              <textarea name="description" rows={4} defaultValue={company.description ?? ""} className="p-input" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <SubmitButton className="p-btn-primary" pendingText="Saving…">
                Save profile
              </SubmitButton>
            </div>
          </ActionForm>
        </div>
        <div className="space-y-6">
          <div className="p-card-pad">
            <h2 className="p-h2">Change password</h2>
            <ActionForm action={changeCompanyPasswordAction} resetOnSuccess className="mt-4 space-y-3">
              <div>
                <label className="p-label">Current password</label>
                <input name="current" type="password" required className="p-input" autoComplete="current-password" />
              </div>
              <div>
                <label className="p-label">New password</label>
                <input name="next" type="password" minLength={8} required className="p-input" autoComplete="new-password" />
              </div>
              <div>
                <label className="p-label">Confirm new password</label>
                <input name="confirm" type="password" minLength={8} required className="p-input" autoComplete="new-password" />
              </div>
              <SubmitButton className="p-btn-primary w-full" pendingText="Updating…">
                Update password
              </SubmitButton>
            </ActionForm>
          </div>
          <div className="p-card-pad text-sm">
            <h2 className="p-h2">Login</h2>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between gap-3">
                <dt className="text-sb-text">Email</dt>
                <dd className="font-medium">{session.email}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-sb-text">Approved on</dt>
                <dd className="font-medium">{formatDate(company.approvedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
