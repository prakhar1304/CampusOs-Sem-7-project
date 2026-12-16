import { Megaphone, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRANCHES, BRANCH_NAMES, formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/pro/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/common";
import { createAnnouncementAction, deleteAnnouncement } from "@/app/actions/admin";

export const metadata = { title: "Announcements" };

function audienceLabel(a: string) {
  if (a.startsWith("BATCH:")) return `Batch ${a.slice(6)}`;
  if (a.startsWith("BRANCH:")) return `${a.slice(7)} students`;
  return "All students";
}

export default async function AnnouncementsPage() {
  await requireAdmin();
  const [list, batches] = await Promise.all([
    db.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.studentProfile.findMany({ distinct: ["batch"], select: { batch: true }, orderBy: { batch: "asc" } }),
  ]);
  return (
    <div>
      <PageHeader title="Announcements" description="Broadcast updates to students — they get an in-app notification instantly." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_1fr]">
        <div className="p-card-pad h-fit">
          <p className="p-h2 flex items-center gap-2"><Megaphone size={16} className="text-sb-heading" /> New announcement</p>
          <ActionForm action={createAnnouncementAction} resetOnSuccess className="mt-4 space-y-3">
            <div><label className="p-label">Title</label><input name="title" required className="p-input" placeholder="Pre-placement talk: TechNova" /></div>
            <div><label className="p-label">Message</label><textarea name="body" required rows={5} className="p-input" placeholder="Venue, time and what to bring…" /></div>
            <div>
              <label className="p-label">Audience</label>
              <select name="audienceKind" className="p-input" defaultValue="ALL">
                <option value="ALL">All students</option>
                <option value="BATCH">A specific batch</option>
                <option value="BRANCH">A specific branch</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="p-label">Batch (if batch)</label>
                <select name="batch" className="p-input">{batches.map((b) => <option key={b.batch}>{b.batch}</option>)}</select>
              </div>
              <div>
                <label className="p-label">Branch (if branch)</label>
                <select name="branch" className="p-input">{BRANCHES.map((b) => <option key={b} value={b}>{b} — {BRANCH_NAMES[b]}</option>)}</select>
              </div>
            </div>
            <SubmitButton className="p-btn-primary w-full" pendingText="Sending…">Send announcement</SubmitButton>
          </ActionForm>
        </div>
        <div className="space-y-3">
          {list.length === 0 && <EmptyState title="No announcements yet" />}
          {list.map((a) => (
            <div key={a.id} className="p-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="mt-0.5 text-xs text-sb-text">{formatDateTime(a.createdAt)} · <span className="rounded bg-blue-50 px-1.5 py-0.5 text-sb-heading">{audienceLabel(a.audience)}</span></p>
                </div>
                <form action={deleteAnnouncement}>
                  <input type="hidden" name="id" value={a.id} />
                  <ConfirmButton className="p-btn-ghost p-btn-sm" message="Delete this announcement from the list? (Notifications already sent stay.)"><Trash2 size={14} /></ConfirmButton>
                </form>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-sb-text">{a.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
