import { db } from "./db";
import { rankOf, POINT_RULES, type Breakdown } from "./points";
import { earnedBadges } from "./badges";

/** Everything needed to render a student's profile, dashboard and analytics. */
export async function studentOverview(studentId: string) {
  const s = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { user: { select: { name: true, email: true } } } });
  const [platforms, college, batch, branch, achievementsVerified, sheetSolved, duels, acceptedAnswers, groups, snapshots] = await Promise.all([
    db.platformAccount.findMany({ where: { studentId }, orderBy: { createdAt: "asc" } }),
    rankOf(studentId, s.points),
    rankOf(studentId, s.points, { batch: s.batch }),
    rankOf(studentId, s.points, { branch: s.branch }),
    db.achievement.count({ where: { studentId, status: "VERIFIED" } }),
    db.sheetProblem.count({ where: { sheet: { ownerId: studentId }, status: "SOLVED" } }),
    db.challenge.findMany({ where: { mode: "DUEL", status: "COMPLETED", OR: [{ challengerId: studentId }, { opponentId: studentId }] }, select: { winnerId: true } }),
    db.forumAnswer.count({ where: { authorId: studentId, accepted: true } }),
    db.groupMember.count({ where: { studentId } }),
    db.pointsSnapshot.findMany({ where: { studentId }, orderBy: { date: "asc" }, take: 60 }),
  ]);
  const badges = earnedBadges({
    platforms: platforms.map((p) => ({ platform: p.platform, stats: p.stats })),
    achievementsVerified,
    sheetSolved,
    duelsWon: duels.filter((d) => d.winnerId === studentId).length,
    duelsPlayed: duels.length,
    acceptedAnswers,
    groups,
    streakDays: s.streakDays,
    rank: college.rank,
    cgpa: s.cgpa,
  });
  const breakdown = (s.pointsBreakdown ?? {}) as Partial<Breakdown>;
  const breakdownRows = POINT_RULES.map((r) => ({ key: r.key, label: r.label, rule: r.rule, value: breakdown[r.key] ?? 0 }));
  const get = (p: string) => platforms.find((x) => x.platform === p)?.stats as any;
  const problemsSolved = (get("LEETCODE")?.totalSolved ?? 0) + (get("CODEFORCES")?.solved ?? 0) + (get("CODECHEF")?.solved ?? 0) + (get("GFG")?.solved ?? 0) + sheetSolved;
  return {
    s,
    platforms,
    ranks: { college, batch, branch },
    badges,
    breakdownRows,
    snapshots,
    counts: { achievementsVerified, sheetSolved, duelsWon: duels.filter((d) => d.winnerId === studentId).length, duelsPlayed: duels.length, acceptedAnswers, groups, problemsSolved },
    get,
  };
}

/** Rough skill profile (0–100) used by the radar charts. */
export function skillRadar(o: Awaited<ReturnType<typeof studentOverview>>) {
  const lc = o.get("LEETCODE");
  const cf = o.get("CODEFORCES");
  const gh = o.get("GITHUB");
  const pct = (v: number, max: number) => Math.round(Math.max(0, Math.min(100, (v / max) * 100)));
  return [
    { skill: "Problem solving", value: pct((lc?.totalSolved ?? 0) + (cf?.solved ?? 0), 600) },
    { skill: "Contests", value: pct(Math.max(0, (cf?.rating ?? 0) - 800) + Math.max(0, (lc?.contestRating ?? 0) - 1200), 1400) },
    { skill: "Development", value: pct((gh?.publicRepos ?? 0) * 4 + (gh?.totalStars ?? 0) * 3, 200) },
    { skill: "Academics", value: pct(o.s.cgpa, 10) },
    { skill: "Achievements", value: pct(o.counts.achievementsVerified, 6) },
    { skill: "Community", value: pct(o.counts.acceptedAnswers * 3 + o.counts.groups * 2 + o.counts.duelsPlayed, 30) },
  ];
}
