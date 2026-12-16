import Link from "next/link";
import { ArrowRight, Github, Code2, Trophy, Swords, ListChecks, Users, BarChart3, Briefcase, ShieldCheck, Sparkles, Star, Zap } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { tierFor } from "@/lib/points";
import { Logo } from "@/components/Logo";
import { KAvatar } from "@/components/student/ui";

export const dynamic = "force-dynamic";

async function liveStats() {
  try {
    const [students, companies, drives, placed, top, solves] = await Promise.all([
      db.studentProfile.count(),
      db.company.count({ where: { status: "APPROVED" } }),
      db.drive.count({ where: { status: "OPEN" } }),
      db.studentProfile.count({ where: { placed: true } }),
      db.studentProfile.findMany({ where: { user: { active: true } }, orderBy: { points: "desc" }, take: 5, include: { user: { select: { name: true } } } }),
      db.sheetProblem.count({ where: { status: "SOLVED" } }),
    ]);
    return { students, companies, drives, placed, top, solves };
  } catch {
    return { students: 0, companies: 0, drives: 0, placed: 0, top: [], solves: 0 };
  }
}

export default async function Landing() {
  const [session, stats, settings] = await Promise.all([getSession(), liveStats(), getSettings().catch(() => null)]);
  const domain = settings?.allowedDomains.split(/[\s,]+/)[0] ?? "rungta.com";
  const college = settings?.collegeName ?? "your college";

  return (
    <div className="k-bg min-h-screen font-round text-ink">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-transparent bg-cream/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <nav className="hidden items-center gap-1 text-sm font-semibold md:flex">
            <a href="#features" className="rounded-full px-3 py-2 hover:bg-white/80">Features</a>
            <a href="#points" className="rounded-full px-3 py-2 hover:bg-white/80">How points work</a>
            <a href="#portals" className="rounded-full px-3 py-2 hover:bg-white/80">Portals</a>
            <Link href="/partners" className="rounded-full px-3 py-2 hover:bg-white/80">Recruiters</Link>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Link href={homeFor(session.role)} className="k-btn-dark k-btn-sm">Open dashboard <ArrowRight size={14} /></Link>
            ) : (
              <>
                <Link href="/login" className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-white/80">Log in</Link>
                <Link href="/signup" className="k-btn-dark k-btn-sm">Join free <ArrowRight size={14} /></Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-12 text-center md:pt-20">
        <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-white py-1 pl-1 pr-3 text-xs font-bold shadow-neo-sm">
          <span className="rounded-full bg-ink px-2 py-0.5 uppercase tracking-wider text-white">Campus-only</span>
          Built for @{domain} students. Only them.
        </div>
        <h1 className="mx-auto mt-6 max-w-4xl font-display text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">
          Your placement journey,
          <br />
          <span className="k-hl">gamified.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-700">
          Connect GitHub, LeetCode, Codeforces &amp; more. Earn points for everything you build and solve, climb the college leaderboard, duel your friends — and get hired by companies who can finally <b>see</b> your work.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="k-btn-dark px-6 py-3 text-base">Start climbing — it’s free <ArrowRight size={16} /></Link>
          <Link href="/login" className="k-btn-light px-6 py-3 text-base">I already have an account</Link>
        </div>
        <p className="mt-3 text-xs font-semibold text-neutral-500">Sign up with your @{domain} email · {college}</p>

        {/* floating cards */}
        <div className="relative mx-auto mt-14 grid max-w-5xl gap-5 text-left md:grid-cols-3">
          <div className="k-card k-card-hover -rotate-2 bg-k-blue p-5 md:mt-8">
            <div className="flex items-center justify-between">
              <span className="font-display text-3xl font-extrabold">RANK</span>
              <Trophy className="animate-floaty" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider">Live leaderboard</p>
            <div className="mt-4 space-y-2">
              {(stats.top.length ? stats.top : []).slice(0, 3).map((s, i) => (
                <div key={s.id} className="flex items-center gap-2 rounded-xl border-[1.5px] border-ink bg-white px-2.5 py-1.5 text-sm">
                  <span className="w-5 font-display font-bold">{["🥇", "🥈", "🥉"][i]}</span>
                  <KAvatar name={s.user.name} hue={s.avatarHue} size={26} />
                  <span className="flex-1 truncate font-semibold">{s.user.name}</span>
                  <span className="font-display font-bold">{s.points}</span>
                </div>
              ))}
              {!stats.top.length && <p className="text-sm">Be the first on the board.</p>}
            </div>
          </div>
          <div className="k-card k-card-hover bg-k-yellow p-5">
            <div className="flex items-center justify-between">
              <span className="font-display text-3xl font-extrabold">DUEL</span>
              <Swords className="animate-floaty" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider">Peer-to-peer challenges</p>
            <div className="mt-4 flex items-center justify-between rounded-2xl border-[1.5px] border-ink bg-white p-3">
              <div className="text-center">
                <KAvatar name="Aarav S" hue={210} size={38} />
                <p className="mt-1 font-display text-2xl font-bold">4</p>
              </div>
              <span className="rounded-full border-[1.5px] border-ink bg-k-hot px-2 py-0.5 font-display text-sm font-bold text-white">VS</span>
              <div className="text-center">
                <KAvatar name="Ananya V" hue={320} size={38} />
                <p className="mt-1 font-display text-2xl font-bold">3</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["DSA", "DBMS", "OS", "CN", "OOP"].map((t) => (
                <span key={t} className="k-chip">{t}</span>
              ))}
            </div>
          </div>
          <div className="k-card k-card-hover rotate-2 bg-k-purple p-5 md:mt-8">
            <div className="flex items-center justify-between">
              <span className="font-display text-3xl font-extrabold">HIRED</span>
              <Briefcase className="animate-floaty" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider">Track every round</p>
            <ol className="mt-4 space-y-1.5 text-sm">
              {[
                ["Online Assessment", "✅"],
                ["QA Testing", "✅"],
                ["AI Interview", "⏳"],
                ["Technical", "•"],
                ["HR", "•"],
              ].map(([r, s]) => (
                <li key={r} className="flex items-center justify-between rounded-xl border-[1.5px] border-ink bg-white px-2.5 py-1.5 font-semibold">
                  {r} <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* stats band */}
      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="k-card grid grid-cols-2 divide-ink bg-white md:grid-cols-4 md:divide-x-[1.5px]">
          {[
            { v: stats.students, l: "students climbing", c: "text-k-cta" },
            { v: stats.companies, l: "recruiting partners", c: "text-k-hot" },
            { v: stats.drives, l: "open drives right now", c: "text-emerald-600" },
            { v: stats.solves, l: "sheet problems solved", c: "text-k-orange" },
          ].map((s) => (
            <div key={s.l} className="p-6 text-center">
              <p className={`font-display text-4xl font-extrabold ${s.c}`}>{s.v.toLocaleString("en-IN")}</p>
              <p className="mt-1 text-sm font-semibold text-neutral-600">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-14">
        <div className="text-center">
          <span className="k-chip bg-k-mint">Everything in one place</span>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
            Stop juggling ten tabs. <span className="k-hl-yellow">Start leveling up.</span>
          </h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { icon: <Github />, t: "Connect your platforms", d: "GitHub repos, LeetCode, Codeforces, CodeChef, GFG and HackerRank — synced automatically every night, or instantly with one tap.", c: "bg-k-sky" },
            { icon: <Zap />, t: "Points & ranking", d: "Every problem, repo, verified achievement and duel earns points. See your college, branch and batch rank update live.", c: "bg-k-lemon" },
            { icon: <BarChart3 />, t: "Personal analytics", d: "Points trend, rank history, difficulty split, contest ratings and skill radar — know exactly where to improve.", c: "bg-k-pink" },
            { icon: <Briefcase />, t: "Openings & eligibility", d: "See every drive, check instantly if you’re eligible and why, apply in one click and track each round live.", c: "bg-k-mint" },
            { icon: <Swords />, t: "P2P challenges & Q&A", d: "Duel a classmate on DSA, DBMS, OS… or write your own quiz for a friend. Ask doubts, answer, get upvoted.", c: "bg-k-peach" },
            { icon: <ListChecks />, t: "Bring your own sheet", d: "Striver A2Z, NeetCode 150, Love Babbar, SQL 50 — or paste any list of links. Track solved, revisit and notes.", c: "bg-k-purple" },
          ].map((f) => (
            <div key={f.t} className="k-card k-card-hover p-6">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-ink ${f.c}`}>{f.icon}</span>
              <h3 className="mt-4 font-display text-xl font-bold">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">{f.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 k-card flex flex-col items-center gap-5 bg-ink p-7 text-white md:flex-row">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-[1.5px] border-white bg-k-hot"><Users /></span>
          <div className="flex-1">
            <h3 className="font-display text-2xl font-bold">Study groups that actually ship</h3>
            <p className="mt-1 text-white/75">Create a group, share a join code, add problems and see who solved what. Chat, plan a mock contest, and earn points together.</p>
          </div>
          <Link href="/signup" className="k-btn bg-white text-ink">Create a group <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* points */}
      <section id="points" className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <span className="k-chip bg-k-yellow">Transparent scoring</span>
            <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">Every effort counts. <span className="k-hl">Literally.</span></h2>
            <p className="mt-4 text-neutral-700">Your Campus OS score is the sum of what you do across platforms and on campus. No black box — you can see the breakdown any time.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[0, 300, 700, 1200, 1900, 2800].map((p) => {
                const t = tierFor(p);
                return (
                  <span key={t.name} className="k-chip py-1" style={{ background: t.color + "33" }}>
                    {t.emoji} {t.name} <span className="text-neutral-500">{p}+</span>
                  </span>
                );
              })}
            </div>
          </div>
          <div className="k-card bg-white p-6">
            {[
              { l: "LeetCode · 3 / medium · 6 / hard", p: "+1,200 max", c: "bg-k-lemon" },
              { l: "GitHub · repos, stars & followers", p: "+400 max", c: "bg-k-sky" },
              { l: "Codeforces & CodeChef ratings", p: "+1,200 max", c: "bg-k-blue" },
              { l: "Verified hackathons & certifications", p: "set by college", c: "bg-k-pink" },
              { l: "Sheets, duels & accepted answers", p: "uncapped", c: "bg-k-mint" },
              { l: "Academics · CGPA × 25", p: "+250 max", c: "bg-k-purple" },
            ].map((r) => (
              <div key={r.l} className="flex items-center justify-between border-b border-dashed border-neutral-300 py-3 last:border-0">
                <span className="flex items-center gap-3 text-sm font-semibold">
                  <span className={`h-4 w-4 rounded-full border-[1.5px] border-ink ${r.c}`} /> {r.l}
                </span>
                <span className="font-display font-bold">{r.p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* portals */}
      <section id="portals" className="mx-auto max-w-6xl px-5 py-14">
        <div className="text-center">
          <span className="k-chip bg-k-blue">One login · three portals</span>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">Built for everyone in the placement loop</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: <Sparkles />, t: "Students", c: "bg-k-pink", items: ["Gamified dashboard & tiers", "Live openings with eligibility", "Track every round & notification", "Groups, duels, Q&A, sheets"] },
            { icon: <ShieldCheck />, t: "Placement cell", c: "bg-k-purple", items: ["Approve recruiters & issue logins", "Manage student IDs & records", "Verify achievements, release results", "See every company’s hiring stage"] },
            { icon: <Code2 />, t: "Recruiters", c: "bg-k-yellow", items: ["Browse ranked, data-rich profiles", "Design rounds: QA, AI, technical, HR", "Score in table or pipeline view", "Select directly — students notified"] },
          ].map((p) => (
            <div key={p.t} className={`k-card p-6 ${p.c}`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl border-[1.5px] border-ink bg-white">{p.icon}</span>
              <h3 className="mt-4 font-display text-2xl font-bold">{p.t}</h3>
              <ul className="mt-3 space-y-2">
                {p.items.map((i) => (
                  <li key={i} className="flex items-start gap-2 text-sm font-semibold">
                    <Star size={14} className="mt-0.5 shrink-0 fill-ink" /> {i}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-6">
        <div className="k-card relative overflow-hidden bg-k-lemon p-10 text-center">
          <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">Placement season won’t wait. <span className="k-hl">Neither should you.</span></h2>
          <p className="mx-auto mt-3 max-w-xl text-neutral-700">Join {stats.students > 0 ? `${stats.students} classmates` : "your classmates"} already on Campus OS{stats.placed ? ` — ${stats.placed} placed so far` : ""}.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="k-btn-dark px-6 py-3 text-base">Create my account <ArrowRight size={16} /></Link>
            <Link href="/partners" className="k-btn-light px-6 py-3 text-base">I’m a recruiter</Link>
          </div>
        </div>
      </section>

      <footer className="border-t-[1.5px] border-ink bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm md:flex-row">
          <Logo />
          <p className="text-neutral-600">© {new Date().getFullYear()} Campus OS · {college}</p>
          <div className="flex gap-4 font-semibold">
            <Link href="/login">Log in</Link>
            <Link href="/signup">Sign up</Link>
            <Link href="/partners">Recruiters</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
