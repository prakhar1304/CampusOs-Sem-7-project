// The Campus OS points engine. Every source of points is listed here so students can see exactly how they are scored.
import { db } from "./db";

export const POINT_RULES = [
  { key: "github", label: "GitHub", rule: "4 / public repo (max 40 repos) · 3 / star · 1 / follower (max 100)", cap: 400 },
  { key: "leetcode", label: "LeetCode", rule: "1 / easy · 3 / medium · 6 / hard · +1 per 5 contest rating above 1400", cap: 1200 },
  { key: "codeforces", label: "Codeforces", rule: "rating ÷ 8 above 800 · 1 / problem solved · 3 / contest", cap: 700 },
  { key: "codechef", label: "CodeChef", rule: "rating ÷ 10 above 1000 · 25 / star · 1 / problem", cap: 500 },
  { key: "gfg", label: "GeeksforGeeks", rule: "1 / problem · score ÷ 20", cap: 300 },
  { key: "hackerrank", label: "HackerRank", rule: "10 / badge · 3 / star · 15 / certificate", cap: 250 },
  { key: "achievements", label: "Achievements", rule: "Set by the college when an achievement is verified", cap: null },
  { key: "sheets", label: "Sheets", rule: "2 / sheet problem solved (max 600)", cap: 600 },
  { key: "challenges", label: "P2P Challenges", rule: "25 / duel won · 8 / duel played · 3 / correct quiz answer", cap: null },
  { key: "community", label: "Community", rule: "15 / accepted answer · 3 / answer · 1 / upvote received · 5 / group problem solved", cap: null },
  { key: "academics", label: "Academics", rule: "CGPA × 25 · −20 / active backlog", cap: 250 },
] as const;

export type Breakdown = Record<(typeof POINT_RULES)[number]["key"], number> & { total: number };

const cap = (v: number, c: number | null) => Math.max(0, Math.round(c == null ? v : Math.min(v, c)));

export function platformPoints(platform: string, s: any): number {
  if (!s) return 0;
  switch (platform) {
    case "GITHUB":
      return cap(Math.min(s.publicRepos ?? 0, 40) * 4 + (s.totalStars ?? 0) * 3 + Math.min(s.followers ?? 0, 100), 400);
    case "LEETCODE":
      return cap((s.easy ?? 0) + (s.medium ?? 0) * 3 + (s.hard ?? 0) * 6 + Math.max(0, ((s.contestRating ?? 0) - 1400) / 5), 1200);
    case "CODEFORCES":
      return cap(Math.max(0, (s.rating ?? 0) - 800) / 8 + (s.solved ?? 0) + (s.contests ?? 0) * 3, 700);
    case "CODECHEF":
      return cap(Math.max(0, (s.rating ?? 0) - 1000) / 10 + (s.stars ?? 0) * 25 + (s.solved ?? 0), 500);
    case "GFG":
      return cap((s.solved ?? 0) + (s.score ?? 0) / 20, 300);
    case "HACKERRANK":
      return cap((s.badges ?? 0) * 10 + (s.stars ?? 0) * 3 + (s.certificates ?? 0) * 15, 250);
  }
  return 0;
}

export function suggestedAchievementPoints(category: string, level: string, position?: string | null) {
  const base: Record<string, number> = { HACKATHON: 60, COMPETITION: 50, INTERNSHIP: 80, CERTIFICATION: 30, PUBLICATION: 90, OPEN_SOURCE: 50, OTHER: 20 };
  const mult: Record<string, number> = { COLLEGE: 1, STATE: 1.5, NATIONAL: 2.2, INTERNATIONAL: 3 };
  const pos = /winner|first|1st/i.test(position ?? "") ? 1.6 : /runner|second|2nd|third|3rd|finalist/i.test(position ?? "") ? 1.3 : 1;
  return Math.round((base[category] ?? 20) * (mult[level] ?? 1) * pos);
}

export async function computeBreakdown(studentId: string): Promise<Breakdown> {
  const [student, platforms, achievements, sheetSolved, duels, quizzes, answers, upvotes, groupSolves] = await Promise.all([
    db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, select: { cgpa: true, backlogs: true } }),
    db.platformAccount.findMany({ where: { studentId } }),
    db.achievement.aggregate({ where: { studentId, status: "VERIFIED" }, _sum: { points: true } }),
    db.sheetProblem.count({ where: { sheet: { ownerId: studentId }, status: "SOLVED" } }),
    db.challenge.findMany({ where: { mode: "DUEL", status: "COMPLETED", OR: [{ challengerId: studentId }, { opponentId: studentId }] }, select: { winnerId: true } }),
    db.challenge.findMany({ where: { mode: "CUSTOM", status: "COMPLETED", opponentId: studentId }, select: { opponentScore: true } }),
    db.forumAnswer.findMany({ where: { authorId: studentId }, select: { accepted: true } }),
    db.forumVote.count({ where: { answer: { authorId: studentId } } }),
    db.groupProblemSolve.count({ where: { studentId } }),
  ]);

  const b: Breakdown = { github: 0, leetcode: 0, codeforces: 0, codechef: 0, gfg: 0, hackerrank: 0, achievements: 0, sheets: 0, challenges: 0, community: 0, academics: 0, total: 0 };
  for (const p of platforms) {
    const k = p.platform.toLowerCase() as keyof Breakdown;
    if (k in b) b[k] = platformPoints(p.platform, p.stats);
  }
  b.achievements = achievements._sum.points ?? 0;
  b.sheets = cap(sheetSolved * 2, 600);
  b.challenges = duels.filter((d) => d.winnerId === studentId).length * 25 + duels.length * 8 + quizzes.reduce((s, q) => s + (q.opponentScore ?? 0) * 3, 0);
  b.community = answers.filter((a) => a.accepted).length * 15 + answers.length * 3 + upvotes + groupSolves * 5;
  b.academics = cap(student.cgpa * 25 - student.backlogs * 20, 250);
  b.total = Object.entries(b).reduce((s, [k, v]) => (k === "total" ? s : s + v), 0);
  return b;
}

export async function recomputePoints(studentId: string) {
  const b = await computeBreakdown(studentId);
  await db.studentProfile.update({ where: { id: studentId }, data: { points: b.total, pointsBreakdown: b } });
  return b;
}

// ───────────── tiers & ranks ─────────────

export const TIERS = [
  { name: "Rookie", min: 0, color: "#94a3b8", emoji: "🌱" },
  { name: "Explorer", min: 300, color: "#60a5fa", emoji: "🧭" },
  { name: "Challenger", min: 700, color: "#34d399", emoji: "⚔️" },
  { name: "Elite", min: 1200, color: "#a78bfa", emoji: "💎" },
  { name: "Legend", min: 1900, color: "#f59e0b", emoji: "👑" },
  { name: "Mythic", min: 2800, color: "#ff08a7", emoji: "🔥" },
];

export function tierFor(points: number) {
  let idx = 0;
  TIERS.forEach((t, i) => {
    if (points >= t.min) idx = i;
  });
  const tier = TIERS[idx];
  const next = TIERS[idx + 1] ?? null;
  const progress = next ? (points - tier.min) / (next.min - tier.min) : 1;
  return { ...tier, level: idx + 1, next, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.min - points : 0 };
}

/** 1-based rank among active students (optionally within a batch / branch). */
export async function rankOf(studentId: string, points: number, scope: { batch?: number; branch?: string } = {}) {
  const higher = await db.studentProfile.count({ where: { points: { gt: points }, user: { active: true }, ...(scope.batch ? { batch: scope.batch } : {}), ...(scope.branch ? { branch: scope.branch } : {}) } });
  const total = await db.studentProfile.count({ where: { user: { active: true }, ...(scope.batch ? { batch: scope.batch } : {}), ...(scope.branch ? { branch: scope.branch } : {}) } });
  return { rank: higher + 1, total, percentile: total ? Math.round(((total - higher - 1) / Math.max(1, total - 1)) * 100) : 100 };
}
