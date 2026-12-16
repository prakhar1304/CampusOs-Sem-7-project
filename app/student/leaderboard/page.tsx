import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { tierFor } from "@/lib/points";
import { BRANCHES } from "@/lib/utils";
import { KAvatar, KHeader } from "@/components/student/ui";

export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ branch?: string; batch?: string; q?: string }> }) {
  const { student } = await requireStudent();
  const sp = await searchParams;
  const where = {
    user: { active: true },
    ...(sp.branch ? { branch: sp.branch } : {}),
    ...(sp.batch ? { batch: Number(sp.batch) } : {}),
  };
  const all = await db.studentProfile.findMany({ where, orderBy: [{ points: "desc" }, { cgpa: "desc" }], include: { user: { select: { name: true } }, snapshots: { orderBy: { date: "desc" }, take: 8, select: { rank: true } } } });
  const ranked = all.map((s, i) => ({ ...s, rank: i + 1 }));
  const list = sp.q ? ranked.filter((s) => s.user.name.toLowerCase().includes(sp.q!.toLowerCase()) || s.rollNo.toLowerCase().includes(sp.q!.toLowerCase())) : ranked;
  const podium = ranked.slice(0, 3);
  const me = ranked.find((s) => s.id === student.id);
  const batches = [...new Set((await db.studentProfile.findMany({ select: { batch: true }, distinct: ["batch"] })).map((b) => b.batch))].sort();

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { branch: sp.branch, batch: sp.batch, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/student/leaderboard${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <KHeader emoji="🏆" title="The" highlight="leaderboard" sub="Ranked by Campus OS points. Synced daily — refresh your platforms to climb faster." />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href={qs({ branch: undefined })} className={`k-chip px-3 py-1.5 ${!sp.branch ? "bg-ink text-white" : "bg-white"}`}>All branches</Link>
        {BRANCHES.map((b) => (
          <Link key={b} href={qs({ branch: b })} className={`k-chip px-3 py-1.5 ${sp.branch === b ? "bg-ink text-white" : "bg-white"}`}>{b}</Link>
        ))}
        <span className="mx-1 h-6 w-px bg-neutral-300" />
        <Link href={qs({ batch: undefined })} className={`k-chip px-3 py-1.5 ${!sp.batch ? "bg-ink text-white" : "bg-white"}`}>All batches</Link>
        {batches.map((b) => (
          <Link key={b} href={qs({ batch: String(b) })} className={`k-chip px-3 py-1.5 ${sp.batch === String(b) ? "bg-ink text-white" : "bg-white"}`}>{b}</Link>
        ))}
        <form className="ml-auto" action="/student/leaderboard">
          {sp.branch && <input type="hidden" name="branch" value={sp.branch} />}
          {sp.batch && <input type="hidden" name="batch" value={sp.batch} />}
          <input name="q" defaultValue={sp.q} placeholder="Search name or roll no…" className="k-input w-56 py-1.5" />
        </form>
      </div>

      {/* podium */}
      {!sp.q && podium.length === 3 && (
        <div className="mb-8 grid grid-cols-3 items-end gap-3 md:gap-6">
          {[podium[1], podium[0], podium[2]].map((p, i) => {
            const place = [2, 1, 3][i];
            const h = ["h-28", "h-36", "h-24"][i];
            const bg = ["bg-k-sky", "bg-k-yellow", "bg-k-peach"][i];
            return (
              <Link key={p.id} href={p.id === student.id ? "/student/profile" : `/student/u/${p.id}`} className="flex flex-col items-center text-center">
                <span className="text-3xl">{["🥈", "🥇", "🥉"][i]}</span>
                <KAvatar name={p.user.name} hue={p.avatarHue} size={place === 1 ? 72 : 58} className="shadow-neo-sm" />
                <p className="mt-2 max-w-full truncate font-display font-bold">{p.user.name}</p>
                <p className="text-xs font-bold text-neutral-600">{p.branch} · {tierFor(p.points).emoji} {tierFor(p.points).name}</p>
                <div className={`k-card mt-2 flex w-full items-start justify-center pt-3 ${h} ${bg}`}>
                  <span className="font-display text-2xl font-extrabold">{p.points}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {me && !sp.q && (
        <div className="k-card mb-4 flex items-center gap-4 bg-k-lemon p-4">
          <span className="font-display text-2xl font-extrabold">#{me.rank}</span>
          <KAvatar name={me.user.name} hue={me.avatarHue} size={40} />
          <div className="flex-1">
            <p className="font-bold">That’s you!</p>
            <p className="text-xs font-semibold text-neutral-700">{me.rank > 1 ? `${ranked[me.rank - 2].points - me.points + 1} pts to reach #${me.rank - 1}` : "You’re at the top 👑"}</p>
          </div>
          <span className="font-display text-2xl font-bold">{me.points}</span>
        </div>
      )}

      <div className="k-card overflow-x-auto p-2">
        <table className="k-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student</th>
              <th>Branch</th>
              <th>Tier</th>
              <th className="text-right">Δ 7d</th>
              <th className="text-right">Points</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const t = tierFor(s.points);
              const old = s.snapshots[s.snapshots.length - 1]?.rank;
              const latest = s.snapshots[0]?.rank;
              const delta = old && latest && !sp.branch && !sp.batch ? old - latest : null;
              return (
                <tr key={s.id} className={s.id === student.id ? "bg-k-lemon/60" : ""}>
                  <td className="font-display text-lg font-bold">{s.rank <= 3 ? ["🥇", "🥈", "🥉"][s.rank - 1] : `#${s.rank}`}</td>
                  <td>
                    <Link href={s.id === student.id ? "/student/profile" : `/student/u/${s.id}`} className="flex items-center gap-3 hover:underline">
                      <KAvatar name={s.user.name} hue={s.avatarHue} size={32} />
                      <span>
                        <span className="block font-bold">{s.user.name}{s.id === student.id && " (you)"}</span>
                        <span className="block text-xs text-neutral-500">{s.rollNo}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="font-semibold">{s.branch} · {s.batch}</td>
                  <td>
                    <span className="k-chip" style={{ background: t.color + "33" }}>{t.emoji} {t.name}</span>
                  </td>
                  <td className={`text-right font-bold ${delta && delta > 0 ? "text-emerald-600" : delta && delta < 0 ? "text-red-600" : "text-neutral-400"}`}>{delta ? (delta > 0 ? `▲${delta}` : `▼${-delta}`) : "–"}</td>
                  <td className="text-right font-display text-lg font-bold">{s.points.toLocaleString("en-IN")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-center text-sm text-neutral-600">No students match.</p>}
      </div>
    </div>
  );
}
