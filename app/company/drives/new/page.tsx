import { requireCompany } from "@/lib/auth";
import { createDriveAction } from "@/app/actions/company";
import { ActionForm, SubmitButton } from "@/components/common";
import { PageHeader } from "@/components/pro/ui";
import { DriveFields } from "@/components/company/DriveFields";

export const metadata = { title: "New drive" };

export default async function NewDrivePage() {
  await requireCompany();
  const deadline = new Date(Date.now() + 14 * 86400000);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Create a campus drive" description="Eligible students are notified as soon as you publish." back={{ href: "/company/drives", label: "Drives" }} />
      <ActionForm action={createDriveAction}>
        <DriveFields d={{ deadline, batches: [new Date().getFullYear() + 1] }} />
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t border-sb-line bg-sb-bg/90 py-4 backdrop-blur">
          <SubmitButton className="p-btn-primary" pendingText="Publishing…">
            Publish drive
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
