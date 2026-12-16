import { ExternalLink, Star, GitFork, Unplug, Clock } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLATFORMS, PLATFORM_KEYS, headline, type GithubStats } from "@/lib/platforms";
import { platformPoints } from "@/lib/points";
import { getSettings } from "@/lib/settings";
import { timeAgo } from "@/lib/utils";
import { connectPlatformAction, disconnectPlatformAction } from "@/app/actions/student";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/common";
import { KHeader } from "@/components/student/ui";
import { RefreshButton } from "@/components/student/RefreshButton";

export const metadata = { title: "Platforms" };

const HINT: Record<string, string> = {
  GITHUB: "Repositories, stars, followers & languages",
  LEETCODE: "Solved by difficulty + contest rating",
  CODEFORCES: "Rating, contests & solved problems",
  CODECHEF: "Rating, stars & problems solved",
  GFG: "Coding score, problems & streak",
  HACKERRANK: "Badges, stars & certificates",
};
const BG: Record<string, string> = { GITHUB: "bg-k-sky", LEETCODE: "bg-k-lemon", CODEFORCES: "bg-k-blue", CODECHEF: "bg-k-peach", GFG: "bg-k-mint", HACKERRANK: "bg-k-lilac" };

function cronToText(expr: string, enabled: string) {
  if (enabled !== "true") return "Automatic sync is paused by the placement cell";
  const m = expr.match(/^(\d+)\s+(\d+)\s+\*\s+\*\s+\*$/);
  if (m) return `Auto-sync runs every day at ${m[2].padStart(2, "0")}:${m[1].padStart(2, "0")} IST`;
  return `Auto-sync schedule: ${expr}`;
}

export default async function PlatformsPage() {
  const { student } = await requireStudent();
  const [accounts, settings] = await Promise.all([db.platformAccount.findMany({ where: { studentId: student.id } }), getSettings()]);
  const gh = accounts.find((a) => a.platform === "GITHUB");
  const ghStats = gh?.stats as unknown as GithubStats | undefined;

  return (
    <div>
      <KHeader emoji="🔌" title="Connect your" highlight="platforms" sub="Link your profiles once — we keep your stats and points up to date." actions={<RefreshButton label="Fetch live now" />} />
      <p className="-mt-3 mb-6 flex items-center gap-1.5 text-sm font-semibold text-neutral-600">
        <Clock size={14} /> {cronToText(settings.syncCron, settings.syncEnabled)} · or tap “Fetch live now” any time.
      </p>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {PLATFORM_KEYS.map((key) => {
          const p = PLATFORMS[key];
          const acc = accounts.find((a) => a.platform === key);
          const stats = headline(key, acc?.stats);
          return (
            <div key={key} className="k-card flex flex-col overflow-hidden">
              <div className={`flex items-center justify-between border-b-[1.5px] border-ink px-5 py-4 ${BG[key]}`}>
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border-[1.5px] border-ink font-display text-lg font-bold text-white" style={{ background: p.color }}>{p.name[0]}</span>
                  <div>
                    <p className="font-display text-lg font-bold">{p.name}</p>
                    <p className="text-xs font-semibold text-neutral-700">{HINT[key]}</p>
                  </div>
                </div>
                {acc && <span className="k-chip bg-white">+{platformPoints(key, acc.stats)} pts</span>}
              </div>
              <div className="flex flex-1 flex-col p-5">
                {acc ? (
                  <>
                    <a href={p.url(acc.username)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold hover:underline">
                      @{acc.username} <ExternalLink size={13} />
                    </a>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {stats.map((s) => (
                        <div key={s.label} className="rounded-xl border-[1.5px] border-ink bg-neutral-50 px-2 py-2 text-center">
                          <p className="font-display text-lg font-bold capitalize leading-tight">{s.value}</p>
                          <p className="text-[11px] font-bold uppercase text-neutral-500">{s.label}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-4 text-xs font-semibold text-neutral-500">
                      <span>Updated {acc.lastSynced ? timeAgo(acc.lastSynced) : "—"}</span>
                      <form action={disconnectPlatformAction}>
                        <input type="hidden" name="platform" value={key} />
                        <ConfirmButton message={`Disconnect ${p.name}? Points from it will be removed.`} className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-red-100 hover:text-red-700">
                          <Unplug size={12} /> Disconnect
                        </ConfirmButton>
                      </form>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-bold text-neutral-600">Change username</summary>
                      <ActionForm action={connectPlatformAction} theme="k" className="mt-2">
                        <input type="hidden" name="platform" value={key} />
                        <div className="flex gap-2">
                          <input name="username" defaultValue={acc.username} className="k-input py-2" required />
                          <SubmitButton className="k-btn-dark k-btn-sm" pendingText="…">Save</SubmitButton>
                        </div>
                      </ActionForm>
                    </details>
                  </>
                ) : (
                  <ActionForm action={connectPlatformAction} theme="k" className="mt-auto">
                    <input type="hidden" name="platform" value={key} />
                    <label className="k-label">Username or profile link</label>
                    <div className="flex gap-2">
                      <input name="username" placeholder={key === "GITHUB" ? "octocat" : "your-handle"} className="k-input py-2" required />
                      <SubmitButton className="k-btn-dark k-btn-sm" pendingText="Checking…">Connect</SubmitButton>
                    </div>
                  </ActionForm>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {ghStats && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="k-sub">Your GitHub repositories</h2>
            <div className="flex flex-wrap gap-1.5">
              {ghStats.topLanguages?.map((l) => (
                <span key={l.name} className="k-chip">{l.name} · {l.count}</span>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ghStats.repos?.map((r) => (
              <a key={r.name + r.url} href={r.url} target="_blank" rel="noreferrer" className="k-card k-card-hover block p-4">
                <p className="truncate font-display font-bold">{r.name}</p>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-neutral-600">{r.description || "No description"}</p>
                <div className="mt-3 flex items-center gap-3 text-xs font-bold">
                  {r.language && <span className="k-chip bg-k-lilac">{r.language}</span>}
                  <span className="flex items-center gap-1"><Star size={13} /> {r.stars}</span>
                  <span className="flex items-center gap-1"><GitFork size={13} /> {r.forks}</span>
                  <span className="ml-auto text-neutral-500">{timeAgo(r.updatedAt)}</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
