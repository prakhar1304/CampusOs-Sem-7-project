import { ShieldCheck, Clock, RefreshCw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getSettings, parseDomains } from "@/lib/settings";
import { cronStatus } from "@/lib/cron";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, StatusBadge } from "@/components/pro/ui";
import { ActionForm, SubmitButton } from "@/components/common";
import { saveGeneralSettingsAction, saveSyncSettingsAction, syncAllNowAction } from "@/app/actions/admin";

export const metadata = { title: "Settings" };

function cronToTime(expr: string) {
  const m = expr.match(/^(\d{1,2}) (\d{1,2}) \* \* \*$/);
  if (!m) return null;
  return `${m[2].padStart(2, "0")}:${m[1].padStart(2, "0")}`;
}

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  const status = cronStatus();
  const time = cronToTime(s.syncCron);
  const domains = parseDomains(s.allowedDomains);

  return (
    <div className="max-w-4xl">
      <PageHeader title="Settings" description="College identity, login restrictions and the coding-platform sync schedule." />

      <div className="p-card-pad">
        <p className="p-h2 flex items-center gap-2"><ShieldCheck size={16} className="text-sb-heading" /> College & login restriction</p>
        <p className="mt-1 text-sm text-sb-text">Students and placement-cell staff can only register and sign in with these email domains. Recruiters sign in with the credentials you generate.</p>
        <ActionForm action={saveGeneralSettingsAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="p-label">College name</label><input name="collegeName" defaultValue={s.collegeName} className="p-input" required /></div>
          <div className="sm:col-span-2">
            <label className="p-label">Allowed email domains (comma separated)</label>
            <input name="allowedDomains" defaultValue={domains.join(", ")} className="p-input font-mono" required />
            <p className="mt-1 text-xs text-sb-text">Currently allowed: {domains.map((d) => <code key={d} className="mr-1 rounded bg-neutral-100 px-1">@{d}</code>)} — subdomains (e.g. @cse.{domains[0]}) are allowed too.</p>
          </div>
          <div><SubmitButton className="p-btn-primary">Save</SubmitButton></div>
        </ActionForm>
      </div>

      <div className="mt-4 p-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="p-h2 flex items-center gap-2"><Clock size={16} className="text-sb-heading" /> Scheduled platform sync</p>
          {status.active ? <StatusBadge status="ACTIVE" label={`Running · ${status.expr}`} /> : <StatusBadge status="INACTIVE" label="Not scheduled" />}
        </div>
        <p className="mt-1 text-sm text-sb-text">Every day at the chosen time, Campus OS refreshes all students' GitHub, LeetCode, Codeforces, CodeChef, GFG and HackerRank stats, recomputes points and records the daily rank. Times are in IST (Asia/Kolkata).</p>
        <ActionForm action={saveSyncSettingsAction} className="mt-4 space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="syncEnabled" defaultChecked={s.syncEnabled === "true"} className="h-4 w-4 rounded accent-sb-blue" /> Enable scheduled sync
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex gap-3 rounded-lg border border-sb-line p-3">
              <input type="radio" name="mode" value="daily" defaultChecked={!!time} className="mt-1 accent-sb-blue" />
              <span className="flex-1">
                <span className="block text-sm font-medium">Daily at a time</span>
                <input type="time" name="time" defaultValue={time ?? "02:00"} className="p-input mt-2" />
              </span>
            </label>
            <label className="flex gap-3 rounded-lg border border-sb-line p-3">
              <input type="radio" name="mode" value="custom" defaultChecked={!time} className="mt-1 accent-sb-blue" />
              <span className="flex-1">
                <span className="block text-sm font-medium">Custom cron expression</span>
                <input name="cron" defaultValue={s.syncCron} className="p-input mt-2 font-mono" placeholder="0 */6 * * *" />
              </span>
            </label>
          </div>
          <SubmitButton className="p-btn-primary">Save schedule</SubmitButton>
        </ActionForm>
      </div>

      <div className="mt-4 p-card-pad">
        <p className="p-h2 flex items-center gap-2"><RefreshCw size={16} className="text-sb-heading" /> Run a sync now</p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-sb-text">Last run</dt><dd className="font-medium">{s.lastSyncAt ? formatDateTime(s.lastSyncAt) : "Not yet"}</dd></div>
          <div><dt className="text-sb-text">Summary</dt><dd className="font-medium">{s.lastSyncSummary || "—"}</dd></div>
        </dl>
        <ActionForm action={syncAllNowAction} className="mt-4">
          <SubmitButton className="p-btn-blue" pendingText="Syncing all students… this can take a minute">Sync all students now</SubmitButton>
        </ActionForm>
        <div className="mt-5 rounded-lg bg-neutral-50 p-3 text-xs text-sb-text">
          <p className="font-medium text-sb-ink">External trigger (optional)</p>
          <p className="mt-1">
            You can also trigger the sync from Windows Task Scheduler or any cron service with <code className="rounded bg-white px-1 ring-1 ring-sb-line">GET /api/cron/sync?secret=…</code> — use the <code className="rounded bg-white px-1 ring-1 ring-sb-line">CRON_SECRET</code> value from the server's <code>.env</code> file.
          </p>
        </div>
      </div>
    </div>
  );
}
