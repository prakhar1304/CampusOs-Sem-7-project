import { notFound } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateDriveAction } from "@/app/actions/company";
import { ActionForm, SubmitButton } from "@/components/common";
import { PageHeader } from "@/components/pro/ui";
import { DriveFields } from "@/components/company/DriveFields";

export const metadata = { title: "Edit drive" };

export default async function EditDrivePage({ params }: { params: Promise<{ id: string }> }) {
  const { company } = await requireCompany();
  const { id } = await params;
  const drive = await db.drive.findFirst({
    where: { id, companyId: company.id },
    include: { rounds: { orderBy: { order: "asc" }, include: { _count: { select: { results: true, currentApps: true } } } } },
  });
  if (!drive) notFound();
  const rounds = drive.rounds.map((r) => ({ id: r.id, name: r.name, type: r.type, maxScore: r.maxScore, passScore: r.passScore, scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null, description: r.description }));
  const locked = drive.rounds.filter((r) => r._count.results > 0 || r._count.currentApps > 0).map((r) => r.id);
  return (
    <div className="max-w-4xl">
      <PageHeader title={`Edit: ${drive.title}`} description="Update details, eligibility, status or rounds. Rounds that already have candidates can't be removed." back={{ href: `/company/drives/${drive.id}`, label: "Back to pipeline" }} />
      <ActionForm action={updateDriveAction}>
        <input type="hidden" name="driveId" value={drive.id} />
        <DriveFields d={drive} rounds={rounds} lockedRoundIds={locked} showStatus />
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t border-sb-line bg-sb-bg/90 py-4 backdrop-blur">
          <SubmitButton className="p-btn-primary" pendingText="Saving…">
            Save changes
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
