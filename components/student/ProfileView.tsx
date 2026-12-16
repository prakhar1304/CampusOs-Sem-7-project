import { ExternalLink, Linkedin, FileText } from "lucide-react";
import { PLATFORMS, headline } from "@/lib/platforms";
import { ACHIEVEMENT_CATEGORIES, BRANCH_NAMES, formatDate } from "@/lib/utils";
import type { studentOverview } from "@/lib/student-data";
import { skillRadar } from "@/lib/student-data";
import { KAvatar, XPBar, TierPill } from "./ui";
import { SkillRadar } from "@/components/charts";

type O = Awaited<ReturnType<typeof studentOverview>>;

/** Read-only, gamified profile card used for "my profile" and classmates' profiles. */
export function ProfileView({ o, achievements, actions }: { o: O; achievements: { id: string; title: string; category: string; level: string; position: string | null; date: Date; points: number }[]; actions?: React.ReactNode }) {
  const s = o.s;
  return (
    <div className="space-y-6">
      <div className="k-card overflow-hidden">
        <div className="h-24 border-b-[1.5px] border-ink" style={{ background: `linear-gradient(120deg, hsl(${s.avatarHue} 90% 85%), hsl(${(s.avatarHue + 60) % 360} 90% 88%))` }} />
        <div className="flex flex-wrap items-end gap-5 px-6 pb-6">
          <KAvatar name={s.user.name} hue={s.avatarHue} size={96} className="-mt-12 shadow-neo" />
          <div className="min-w-[220px] flex-1 pt-3">
            <h1 className="font-display text-3xl font-bold">{s.user.name}</h1>
            <p className="font-semibold text-neutral-600">{s.headline || `${BRANCH_NAMES[s.branch] ?? s.branch} student`}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="k-chip bg-k-sky">{s.rollNo}</span>
              <span className="k-chip bg-k-lemon">{s.branch} · Batch {s.batch}</span>
              <span className="k-chip bg-k-mint">CGPA {s.cgpa.toFixed(2)}</span>
              <TierPill points={s.points} />
              {s.placed && <span className="k-chip bg-ink text-white">Placed 🎉</span>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <p className="font-display text-4xl font-extrabold">{s.points.toLocaleString("en-IN")} <span className="text-base">pts</span></p>
            <p className="text-sm font-bold">#{o.ranks.college.rank} in college · #{o.ranks.branch.rank} in {s.branch}</p>
            {actions}
          </div>
        </div>
        <div className="border-t-[1.5px] border-ink px-6 py-4">
          <XPBar points={s.points} />
          {s.bio && <p className="mt-3 text-sm text-neutral-700">{s.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-bold">
            {s.linkedinUrl && <a href={s.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline"><Linkedin size={14} /> LinkedIn</a>}
            {s.resumeUrl && <a href={s.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline"><FileText size={14} /> Resume</a>}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5 xl:col-span-2">
          <h2 className="k-sub mb-3">Platforms</h2>
          {o.platforms.length === 0 ? (
            <p className="text-sm text-neutral-600">No platforms connected yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {o.platforms.map((p) => {
                const meta = PLATFORMS[p.platform as keyof typeof PLATFORMS];
                return (
                  <div key={p.id} className="rounded-2xl border-[1.5px] border-ink bg-white p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{meta?.name}</p>
                      <a href={meta?.url(p.username)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600 hover:underline">@{p.username} <ExternalLink size={11} /></a>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {headline(p.platform, p.stats).map((h) => (
                        <div key={h.label} className="rounded-xl bg-neutral-50 py-1.5 text-center">
                          <p className="font-display font-bold capitalize">{h.value}</p>
                          <p className="text-[10px] font-bold uppercase text-neutral-500">{h.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="k-card p-5">
          <h2 className="k-sub">Skill radar</h2>
          <SkillRadar data={skillRadar(o)} height={240} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="k-card p-5">
          <h2 className="k-sub mb-3">Verified achievements</h2>
          {achievements.length === 0 ? (
            <p className="text-sm text-neutral-600">None yet.</p>
          ) : (
            <ul className="space-y-2">
              {achievements.map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-2xl border-[1.5px] border-ink bg-white px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{a.title}</p>
                    <p className="text-xs font-semibold text-neutral-500">{ACHIEVEMENT_CATEGORIES[a.category]} · {a.level.toLowerCase()} {a.position && `· ${a.position}`} · {formatDate(a.date)}</p>
                  </div>
                  <span className="k-chip bg-k-mint">+{a.points}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="k-card p-5">
          <h2 className="k-sub mb-3">Badges</h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7 xl:grid-cols-5">
            {o.badges.map((b) => (
              <div key={b.id} title={`${b.name}: ${b.desc}`} className={`flex flex-col items-center rounded-2xl border-[1.5px] p-2 text-center ${b.earned ? "border-ink" : "border-dashed border-neutral-300 opacity-35 grayscale"}`} style={{ background: b.earned ? b.color : "#fff" }}>
                <span className="text-xl">{b.emoji}</span>
                <span className="text-[10px] font-bold leading-tight">{b.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
