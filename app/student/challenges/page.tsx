import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBJECTS, SUBJECT_NAMES, timeAgo } from "@/lib/utils";
import { declineChallengeAction } from "@/app/actions/social";
import { SubmitButton } from "@/components/common";
import { KAvatar, KEmpty, KHeader, KStat, KStatus } from "@/components/student/ui";
import { ChallengeComposer } from "@/components/student/ChallengeComposer";

export const metadata = { title: "P2P Challenges" };

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ to?: string; sent?: string }> }) {
  const { student } = await requireStudent();
  const sp = await searchParams;
  const include = { challenger: { include: { user: { select: { name: true } } } }, opponent: { include: { user: { select: { name: true } } } } };
  const [all, classmates] = await Promise.all([
    db.challenge.findMany({ where: { OR: [{ challengerId: student.id }, { opponentId: student.id }] }, include, orderBy: { createdAt: "desc" }, take: 60 }),
    db.studentProfile.findMany({ where: { NOT: { id: student.id }, user: { active: true } }, select: { id: true, rollNo: true, user: { select: { name: true } } }, orderBy: { user: { name: "asc" } } }),
  ]);
  const myTurn = all.filter((c) => c.status === "ACTIVE" && ((c.opponentId === student.id && c.opponentScore === null) || (c.challengerId === student.id && c.mode === "DUEL" && c.challengerScore === null)));
  const waiting = all.filter((c) => c.status === "ACTIVE" && !myTurn.includes(c));
  const done = all.filter((c) => c.status === "COMPLETED" || c.status === "DECLINED");
  const duels = done.filter((c) => c.mode === "DUEL" && c.status === "COMPLETED");
  const wins = duels.filter((c) => c.winnerId === student.id).length;

  // subject leaderboard (duel wins)
  const top = await db.challenge.groupBy({ by: ["winnerId"], where: { mode: "DUEL", status: "COMPLETED", winnerId: { not: null } }, _count: true, orderBy: { _count: { winnerId: "desc" } }, take: 5 });
  const topProfiles = await db.studentProfile.findMany({ where: { id: { in: top.map((t) => t.winnerId!) } }, select: { id: true, avatarHue: true, user: { select: { name: true } } } });
  const defaultTo = sp.to ? classmates.find((c) => c.id === sp.to)?.rollNo : undefined;

  const other = (c: (typeof all)[number]) => (c.challengerId === student.id ? c.opponent : c.challenger);

  return (
    <div>
      <KHeader emoji="⚔️" title="P2P" highlight="challenges" sub="Duel classmates on any subject, or quiz a friend on what you studied together. Wins = points." />
      {sp.sent && <p className="k-card mb-5 bg-k-mint p-3 font-bold">Quiz sent! You’ll get a notification when they finish. 🧠</p>}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KStat label="Duels played" value={duels.length} color="bg-k-sky" />
        <KStat label="Wins" value={wins} color="bg-k-mint" />
        <KStat label="Win rate" value={duels.length ? `${Math.round((wins / duels.length) * 100)}%` : "—"} color="bg-k-lemon" />
        <KStat label="Your turn" value={myTurn.length} color="bg-k-pink" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section>
            <h2 className="k-sub mb-3">Your turn 🔔</h2>
            {myTurn.length === 0 ? (
              <KEmpty emoji="😴" title="Nothing waiting on you" text="Challenge someone and get the ball rolling." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {myTurn.map((c) => (
                  <div key={c.id} className="k-card bg-k-yellow p-4">
                    <div className="flex items-center gap-3">
                      <KAvatar name={other(c).user.name} hue={other(c).avatarHue} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{other(c).user.name}</p>
                        <p className="text-xs font-semibold">{c.mode === "DUEL" ? "⚔️ Duel" : "🧠 Quiz"} · {SUBJECT_NAMES[c.subject] ?? c.subject} · {(c.questions as any[]).length} Qs · {timeAgo(c.createdAt)}</p>
                      </div>
                    </div>
                    {c.message && <p className="mt-2 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-sm">“{c.message}”</p>}
                    <div className="mt-3 flex gap-2">
                      <Link href={`/student/challenges/${c.id}`} className="k-btn-dark k-btn-sm">Play now →</Link>
                      {c.opponentId === student.id && (
                        <form action={declineChallengeAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <SubmitButton className="k-btn-light k-btn-sm">Decline</SubmitButton>
                        </form>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {waiting.length > 0 && (
            <section>
              <h2 className="k-sub mb-3">Waiting for them ⏳</h2>
              <div className="k-card divide-y divide-dashed divide-neutral-300">
                {waiting.map((c) => (
                  <Link key={c.id} href={`/student/challenges/${c.id}`} className="flex items-center gap-3 p-3 hover:bg-neutral-50">
                    <KAvatar name={other(c).user.name} hue={other(c).avatarHue} size={32} />
                    <span className="flex-1 truncate text-sm font-bold">{other(c).user.name}</span>
                    <span className="k-chip">{c.subject}</span>
                    <span className="text-xs font-semibold text-neutral-500">{timeAgo(c.createdAt)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="k-sub mb-3">History</h2>
            {done.length === 0 ? (
              <p className="text-sm text-neutral-600">No finished challenges yet.</p>
            ) : (
              <div className="k-card overflow-x-auto p-2">
                <table className="k-table">
                  <thead>
                    <tr>
                      <th>Opponent</th>
                      <th>Type</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {done.map((c) => {
                      const mine = c.challengerId === student.id;
                      const my = mine ? c.challengerScore : c.opponentScore;
                      const their = mine ? c.opponentScore : c.challengerScore;
                      const result = c.status === "DECLINED" ? <KStatus status="DECLINED" /> : c.mode === "CUSTOM" ? <span className="k-chip bg-k-lilac">Quiz</span> : c.winnerId === student.id ? <span className="k-chip bg-k-mint">Won 🏆</span> : <span className="k-chip bg-red-100">Lost</span>;
                      return (
                        <tr key={c.id}>
                          <td>
                            <Link href={`/student/challenges/${c.id}`} className="font-bold hover:underline">{other(c).user.name}</Link>
                          </td>
                          <td>{c.mode === "DUEL" ? "Duel" : mine ? "Quiz (sent)" : "Quiz (received)"}</td>
                          <td>{c.subject}</td>
                          <td className="font-display font-bold">{c.mode === "DUEL" ? `${my ?? "–"} – ${their ?? "–"}` : `${c.opponentScore ?? "–"}/${(c.questions as any[]).length}`}</td>
                          <td>{result}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <div className="k-card p-5">
            <h2 className="k-sub mb-3">New challenge</h2>
            <ChallengeComposer subjects={SUBJECTS.map((s) => ({ key: s, name: SUBJECT_NAMES[s] }))} classmates={classmates.map((c) => ({ id: c.id, name: c.user.name, roll: c.rollNo }))} defaultOpponent={defaultTo} />
          </div>
          <div className="k-card bg-k-lilac p-5">
            <h2 className="k-sub mb-3">Top duelists 🥊</h2>
            <ol className="space-y-2">
              {top.map((t, i) => {
                const p = topProfiles.find((x) => x.id === t.winnerId);
                if (!p) return null;
                return (
                  <li key={t.winnerId} className="flex items-center gap-3 rounded-xl border-[1.5px] border-ink bg-white px-3 py-2 text-sm">
                    <span className="w-5 font-display font-bold">{i + 1}</span>
                    <KAvatar name={p.user.name} hue={p.avatarHue} size={28} />
                    <span className="flex-1 truncate font-bold">{p.user.name}</span>
                    <span className="font-display font-bold">{t._count} W</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
