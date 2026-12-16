import Link from "next/link";
import { ArrowRight, Flame, Trophy, Target, Briefcase, Swords, Zap, CheckCircle2, Circle } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentOverview } from "@/lib/student-data";
import { checkEligibility } from "@/lib/eligibility";
import { PLATFORMS } from "@/lib/platforms";
import { ctcLabel, formatDate, timeAgo } from "@/lib/utils";
import { KAvatar, KStat, KStatus, XPBar } from "@/components/student/ui";
import { RefreshButton } from "@/components/student/RefreshButton";
import { TrendArea, Donut } from "@/components/charts";

export const metadata = { title: "Home" };

export default async function StudentHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { student } = await requireStudent();
  const sp = await searchParams;
  const o = await studentOverview(student.id);
  const [drives, apps, challenges, near, announcements] = await Promise.all([
    db.drive.findMany({ where: { status: "OPEN", deadline: { gte: new Date() } }, include: { company: true, applications: { where: { studentId: student.id }, select: { id: true, status: true } } }, orderBy: { deadline: "asc" } }),
    db.application.findMany({ where: { studentId: student.id, status: { not: "WITHDRAWN" } }, include: { drive: { include: { company: true, rounds: { orderBy: { order: "asc" } } } }, currentRound: true }, orderBy: { updatedAt: "desc" }, take: 4 }),
    db.challenge.findMany({ where: { opponentId: student.id, status: "ACTIVE", opponentScore: null }, include: { challenger: { include: { user: { select: { name: true } } } } }, take: 3, orderBy: { createdAt: "desc" } }),
    db.studentProfile.findMany({ where: { user: { active: true } }, orderBy: [{ points: "desc" }, { id: "asc" }], select: { id: true, points: true, avatarHue: true, branch: true, user: { select: { name: true } } } }),
    db.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 2 }),
  ]);
  const myIdx = near.findIndex((n) => n.id === student.id);
  const nearby = near.slice(Math.max(0, myIdx - 2), myIdx + 3).map((n) => ({ ...n, rank: near.indexOf(n) + 1 }));
  const eligibleDrives = drives.filter((d) => checkEligibility(student, d).eligible && !d.applications.some((a) => a.status !== "WITHDRAWN")).slice(0, 3);
  const trend = o.snapshots.map((s) => ({ day: formatDate(s.date, { day: "numeric", month: "short" }), points: s.points }));
  const weekAgo = o.snapshots.length > 7 ? o.snapshots[o.snapshots.length - 8].points : o.snapshots[0]?.points ?? student.points;
  const weekGain = student.points - weekAgo;
  const first = student.user.name.split(" ")[0];

  const quests = [
    { done: o.platforms.length >= 3, label: "Connect 3 coding platforms", href: "/student/platforms", reward: "+ up to 2,000 pts" },
    { done: o.counts.achievementsVerified > 0, label: "Get an achievement verified", href: "/student/achievements", reward: "+30–270 pts" },
    { done: o.counts.sheetSolved >= 10, label: "Solve 10 problems from a sheet", href: "/student/sheets", reward: "+20 pts" },
    { done: o.counts.duelsPlayed > 0, label: "Play your first P2P duel", href: "/student/challenges", reward: "+8–33 pts" },
    { done: o.counts.groups > 0, label: "Join or create a study group", href: "/student/groups", reward: "+5 / solve" },
  ];

  return (
    <div className="space-y-6">
      {sp.welcome && (
        <div className="k-card animate-pop bg-k-lemon p-5">
          <p className="font-display text-xl font-bold">Welcome aboard, {first}! 🎉</p>
          <p className="mt-1 text-sm">Start by connecting your coding platforms — every repo and problem turns into points.</p>
          <Link href="/student/platforms" className="k-btn-dark k-btn-sm mt-3">Connect platforms <ArrowRight size={14} /></Link>
        </div>
      )}

      {/* hero */}
      <section className="k-card relative overflow-hidden bg-white p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-k-pink/40 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-40 h-48 w-48 rounded-full bg-k-blue/50 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <KAvatar name={student.user.name} hue={student.avatarHue} size={76} />
          <div className="min-w-[240px] flex-1">
            <p className="text-sm font-bold text-neutral-600">{student.rollNo} · {student.branch} · Batch {student.batch}</p>
            <h1 className="font-display text-3xl font-bold md:text-4xl">
              Hey {first} 👋 you’re <span className="k-hl">#{o.ranks.college.rank}</span> on campus
            </h1>
            <XPBar points={student.points} className="mt-3 max-w-lg" />
          </div>
          <div className="flex flex-col items-start gap-2">
            <RefreshButton />
            <p className="text-xs font-semibold text-neutral-500">Last synced {student.lastSyncedAt ? timeAgo(student.lastSyncedAt) : "never"} · auto-sync runs daily</p>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <KStat label="Campus OS points" value={student.points.toLocaleString("en-IN")} color="bg-k-lemon" icon={<Zap size={16} />} sub={weekGain >= 0 ? `▲ ${weekGain} this week` : `▼ ${-weekGain} this week`} />
        <KStat label="College rank" value={`#${o.ranks.college.rank}`} color="bg-k-sky" icon={<Trophy size={16} />} sub={`Top ${100 - o.ranks.college.percentile || 1}% of ${o.ranks.college.total}`} />
        <KStat label={`${student.branch} rank`} value={`#${o.ranks.branch.rank}`} color="bg-k-pink" icon={<Target size={16} />} sub={`of ${o.ranks.branch.total} in branch`} />
        <KStat label="Problems solved" value={o.counts.problemsSolved} color="bg-k-mint" icon={<CheckCircle2 size={16} />} sub="across platforms + sheets" />
        <KStat label="Streak" value={`${student.streakDays}d`} color="bg-k-peach" icon={<Flame size={16} />} sub="come back daily 🔥" />
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5 xl:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="k-sub">Points trend</h2>
            <Link href="/student/analytics" className="text-sm font-bold underline decoration-k-hot decoration-2 underline-offset-2">Full analytics →</Link>
          </div>
          <TrendArea data={trend} x="day" y="points" color="#ff08a7" height={230} name="Points" />
        </div>
        <div className="k-card p-5">
          <h2 className="k-sub">Where points come from</h2>
          <Donut data={o.breakdownRows.map((r) => ({ name: r.label, value: r.value }))} height={190} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {o.breakdownRows.filter((r) => r.value > 0).slice(0, 8).map((r) => (
              <div key={r.key} className="flex justify-between font-semibold">
                <span className="text-neutral-600">{r.label}</span>
                <span>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        {/* quests */}
        <div className="k-card bg-k-lilac p-5">
          <h2 className="k-sub">Quests 🎯</h2>
          <ul className="mt-3 space-y-2">
            {quests.map((q) => (
              <li key={q.label}>
                <Link href={q.href} className="flex items-center gap-3 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-sm font-semibold hover:bg-k-lemon">
                  {q.done ? <CheckCircle2 size={18} className="text-emerald-600" /> : <Circle size={18} className="text-neutral-400" />}
                  <span className={q.done ? "flex-1 text-neutral-400 line-through" : "flex-1"}>{q.label}</span>
                  <span className="text-[11px] text-neutral-500">{q.reward}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* near me */}
        <div className="k-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="k-sub">Your neighbourhood</h2>
            <Link href="/student/leaderboard" className="text-sm font-bold underline decoration-k-cta decoration-2 underline-offset-2">Leaderboard →</Link>
          </div>
          <ul className="mt-3 space-y-2">
            {nearby.map((n) => (
              <li key={n.id} className={`flex items-center gap-3 rounded-xl border-[1.5px] px-3 py-2 text-sm ${n.id === student.id ? "border-ink bg-k-yellow font-bold shadow-neo-sm" : "border-transparent bg-neutral-50"}`}>
                <span className="w-8 font-display font-bold">#{n.rank}</span>
                <KAvatar name={n.user.name} hue={n.avatarHue} size={28} />
                <Link href={n.id === student.id ? "/student/profile" : `/student/u/${n.id}`} className="flex-1 truncate font-semibold hover:underline">
                  {n.id === student.id ? "You" : n.user.name}
                </Link>
                <span className="font-display font-bold">{n.points}</span>
              </li>
            ))}
          </ul>
          {myIdx > 0 && <p className="mt-3 text-xs font-semibold text-neutral-600">{near[myIdx - 1].points - student.points + 1} points to overtake {near[myIdx - 1].user.name.split(" ")[0]} 👀</p>}
        </div>

        {/* challenges */}
        <div className="k-card bg-k-peach p-5">
          <div className="flex items-center justify-between">
            <h2 className="k-sub">Challenges waiting</h2>
            <Swords size={18} />
          </div>
          {challenges.length === 0 ? (
            <p className="mt-3 text-sm">No one has challenged you yet. Be the first to strike ⚔️</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {challenges.map((c) => (
                <li key={c.id}>
                  <Link href={`/student/challenges/${c.id}`} className="flex items-center gap-3 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-sm hover:bg-k-lemon">
                    <span className="k-chip bg-k-pink">{c.subject}</span>
                    <span className="flex-1 truncate font-semibold">{c.challenger.user.name}</span>
                    <span className="text-xs font-bold">Play →</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/student/challenges" className="k-btn-dark k-btn-sm mt-4">Challenge someone</Link>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="k-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="k-sub">Openings you’re eligible for</h2>
            <Link href="/student/openings" className="text-sm font-bold underline decoration-k-hot decoration-2 underline-offset-2">All openings →</Link>
          </div>
          {eligibleDrives.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-600">No new eligible openings right now — keep climbing, some drives need more points.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {eligibleDrives.map((d) => (
                <li key={d.id}>
                  <Link href={`/student/openings/${d.id}`} className="flex items-center gap-3 rounded-2xl border-[1.5px] border-ink bg-white p-3 hover:bg-k-mint/40">
                    <span className="grid h-10 w-10 place-items-center rounded-xl border-[1.5px] border-ink font-display font-bold text-white" style={{ background: d.company.logoColor }}>{d.company.name[0]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{d.title}</p>
                      <p className="text-xs font-semibold text-neutral-600">{d.company.name} · {ctcLabel(d.ctc, d.jobType)} · closes {formatDate(d.deadline, { day: "numeric", month: "short" })}</p>
                    </div>
                    <span className="k-chip bg-k-mint">Eligible ✓</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="k-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="k-sub">Application tracker</h2>
            <Link href="/student/applications" className="text-sm font-bold underline decoration-k-cta decoration-2 underline-offset-2">Details →</Link>
          </div>
          {apps.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-600">You haven’t applied anywhere yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {apps.map((a) => {
                const total = a.drive.rounds.length;
                const idx = a.status === "SELECTED" ? total : a.currentRound ? a.currentRound.order - 1 : 0;
                return (
                  <li key={a.id} className="rounded-2xl border-[1.5px] border-ink bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold">{a.drive.company.name} · {a.drive.title}</p>
                      <KStatus status={a.status} />
                    </div>
                    <div className="mt-2 flex gap-1">
                      {a.drive.rounds.map((r, i) => (
                        <div key={r.id} title={r.name} className={`h-2 flex-1 rounded-full border border-ink ${i < idx ? "bg-emerald-400" : i === idx && a.status === "IN_PROCESS" ? "bg-k-yellow" : a.status === "REJECTED" && i === idx ? "bg-red-300" : "bg-white"}`} />
                      ))}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-neutral-600">
                      {a.status === "SELECTED" ? "Offer received 🎉" : a.status === "REJECTED" ? `Ended at ${a.currentRound?.name ?? "screening"}` : a.currentRound ? `Now: ${a.currentRound.name}` : "Waiting for the process to start"}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5 xl:col-span-2">
          <h2 className="k-sub">Badges</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
            {o.badges.map((b) => (
              <div key={b.id} title={b.desc} className={`flex flex-col items-center rounded-2xl border-[1.5px] p-2 text-center ${b.earned ? "border-ink shadow-neo-sm" : "border-dashed border-neutral-300 opacity-40 grayscale"}`} style={{ background: b.earned ? b.color : "#fff" }}>
                <span className="text-2xl">{b.emoji}</span>
                <span className="mt-1 text-[11px] font-bold leading-tight">{b.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="k-card bg-k-sky p-5">
          <h2 className="k-sub">From the placement cell 📣</h2>
          <ul className="mt-3 space-y-3">
            {announcements.map((a) => (
              <li key={a.id} className="rounded-2xl border-[1.5px] border-ink bg-white p-3">
                <p className="text-sm font-bold">{a.title}</p>
                <p className="mt-1 text-xs text-neutral-700">{a.body}</p>
                <p className="mt-1 text-[11px] font-semibold text-neutral-500">{timeAgo(a.createdAt)}</p>
              </li>
            ))}
            {!announcements.length && <p className="text-sm">Nothing new.</p>}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {o.platforms.map((p) => (
              <span key={p.id} className="k-chip bg-white">{PLATFORMS[p.platform as keyof typeof PLATFORMS]?.name}</span>
            ))}
          </div>
        </div>
      </section>
      <p className="text-center text-xs font-semibold text-neutral-500">
        <Briefcase size={12} className="mr-1 inline" /> {drives.length} open drives on campus right now
      </p>
    </div>
  );
}
