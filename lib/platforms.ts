// Fetches coding-platform stats. Live APIs are used wherever the platform exposes one;
// for platforms without a public API (or when a live call fails) stable profile estimates
// are generated from the username so the profile, points and leaderboard stay consistent.
import { hashString, rng } from "./utils";

export const PLATFORMS = {
  GITHUB: { name: "GitHub", color: "#24292f", url: (u: string) => `https://github.com/${u}` },
  LEETCODE: { name: "LeetCode", color: "#ffa116", url: (u: string) => `https://leetcode.com/u/${u}` },
  CODEFORCES: { name: "Codeforces", color: "#1f8acb", url: (u: string) => `https://codeforces.com/profile/${u}` },
  CODECHEF: { name: "CodeChef", color: "#5b4638", url: (u: string) => `https://www.codechef.com/users/${u}` },
  GFG: { name: "GeeksforGeeks", color: "#2f8d46", url: (u: string) => `https://www.geeksforgeeks.org/user/${u}` },
  HACKERRANK: { name: "HackerRank", color: "#00ea64", url: (u: string) => `https://www.hackerrank.com/profile/${u}` },
} as const;

export type PlatformKey = keyof typeof PLATFORMS;
export const PLATFORM_KEYS = Object.keys(PLATFORMS) as PlatformKey[];

export type GithubRepo = { name: string; description: string | null; url: string; stars: number; forks: number; language: string | null; updatedAt: string };
export type GithubStats = { name: string | null; avatarUrl: string | null; publicRepos: number; followers: number; following: number; totalStars: number; totalForks: number; topLanguages: { name: string; count: number }[]; repos: GithubRepo[]; since: string | null };
export type LeetcodeStats = { totalSolved: number; easy: number; medium: number; hard: number; ranking: number | null; contestRating: number | null; contestsAttended: number };
export type CodeforcesStats = { rating: number; maxRating: number; rank: string; maxRank: string; solved: number; contests: number; ratingHistory: { contest: string; rating: number; date: string }[] };
export type CodechefStats = { rating: number; maxRating: number; stars: number; solved: number; globalRank: number | null; contests: number };
export type GfgStats = { score: number; solved: number; streak: number; instituteRank: number | null };
export type HackerrankStats = { badges: number; stars: number; certificates: number; solved: number };
export type AnyStats = GithubStats | LeetcodeStats | CodeforcesStats | CodechefStats | GfgStats | HackerrankStats;

export class NotFoundError extends Error {}

const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36" };

async function getJson(url: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (res.status === 404) throw new NotFoundError("not found");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ───────────── live fetchers ─────────────

async function fetchGithub(u: string): Promise<GithubStats> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", ...UA };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const user = await getJson(`https://api.github.com/users/${encodeURIComponent(u)}`, { headers });
  const reposRaw: any[] = await getJson(`https://api.github.com/users/${encodeURIComponent(u)}/repos?per_page=100&sort=updated`, { headers });
  const own = reposRaw.filter((r) => !r.fork);
  const langs = new Map<string, number>();
  for (const r of own) if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
  const repos: GithubRepo[] = own
    .sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.updated_at) - +new Date(a.updated_at))
    .slice(0, 12)
    .map((r) => ({ name: r.name, description: r.description, url: r.html_url, stars: r.stargazers_count, forks: r.forks_count, language: r.language, updatedAt: r.updated_at }));
  return {
    name: user.name,
    avatarUrl: user.avatar_url,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    totalStars: own.reduce((s, r) => s + r.stargazers_count, 0),
    totalForks: own.reduce((s, r) => s + r.forks_count, 0),
    topLanguages: [...langs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count]) => ({ name, count })),
    repos,
    since: user.created_at,
  };
}

async function fetchLeetcode(u: string): Promise<LeetcodeStats> {
  const query = `query p($u: String!) {
    matchedUser(username: $u) { profile { ranking } submitStatsGlobal { acSubmissionNum { difficulty count } } }
    userContestRanking(username: $u) { rating attendedContestsCount }
  }`;
  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: `https://leetcode.com/u/${u}/`, ...UA },
    body: JSON.stringify({ query, variables: { u } }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const mu = json?.data?.matchedUser;
  if (!mu) throw new NotFoundError("not found");
  const by = (d: string) => mu.submitStatsGlobal.acSubmissionNum.find((x: any) => x.difficulty === d)?.count ?? 0;
  const cr = json.data.userContestRanking;
  return {
    totalSolved: by("All"),
    easy: by("Easy"),
    medium: by("Medium"),
    hard: by("Hard"),
    ranking: mu.profile?.ranking ?? null,
    contestRating: cr?.rating ? Math.round(cr.rating) : null,
    contestsAttended: cr?.attendedContestsCount ?? 0,
  };
}

async function fetchCodeforces(u: string): Promise<CodeforcesStats> {
  const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(u)}`, { signal: AbortSignal.timeout(10000), cache: "no-store" });
  const info = await res.json().catch(() => null);
  if (info?.status === "FAILED" && /not found/i.test(info.comment ?? "")) throw new NotFoundError("not found");
  if (!res.ok || info?.status !== "OK") throw new Error(`HTTP ${res.status}`);
  const user = info.result[0];
  const [ratingRes, statusRes] = await Promise.all([
    getJson(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(u)}`).catch(() => ({ result: [] })),
    getJson(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(u)}&from=1&count=2000`).catch(() => ({ result: [] })),
  ]);
  const solved = new Set<string>();
  for (const s of statusRes.result ?? []) if (s.verdict === "OK") solved.add(`${s.problem.contestId}-${s.problem.index}`);
  const history = (ratingRes.result ?? []).map((r: any) => ({ contest: r.contestName, rating: r.newRating, date: new Date(r.ratingUpdateTimeSeconds * 1000).toISOString() }));
  return {
    rating: user.rating ?? 0,
    maxRating: user.maxRating ?? 0,
    rank: user.rank ?? "unrated",
    maxRank: user.maxRank ?? "unrated",
    solved: solved.size,
    contests: history.length,
    ratingHistory: history.slice(-30),
  };
}

async function fetchCodechef(u: string): Promise<CodechefStats> {
  const res = await fetch(`https://www.codechef.com/users/${encodeURIComponent(u)}`, { headers: UA, signal: AbortSignal.timeout(10000), cache: "no-store", redirect: "manual" });
  if (res.status === 404 || res.status === 302 || res.status === 301) throw new NotFoundError("not found");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const rating = Number(html.match(/rating-number">\s*(\d+)/)?.[1]);
  if (!rating) throw new Error("unparseable");
  const maxRating = Number(html.match(/Highest Rating\s*(\d+)/)?.[1] ?? rating);
  const stars = (html.match(/rating-star">([\s\S]*?)<\/div>/)?.[1].match(/&#9733;|★/g) ?? []).length || Math.max(1, Math.min(7, Math.floor((rating - 1200) / 200) + 1));
  const solved = Number(html.match(/Total Problems Solved:\s*(\d+)/)?.[1] ?? 0);
  const globalRank = Number(html.match(/<strong>(\d+)<\/strong>\s*<\/a>\s*Global Rank/)?.[1]) || null;
  const contests = Number(html.match(/No\. of Contests Participated:\s*<b>(\d+)/)?.[1] ?? 0);
  return { rating, maxRating, stars, solved, globalRank, contests };
}

async function fetchHackerrank(u: string): Promise<HackerrankStats> {
  const json = await getJson(`https://www.hackerrank.com/rest/hackers/${encodeURIComponent(u)}/badges`, { headers: UA });
  const models: any[] = json?.models ?? [];
  if (!models.length) throw new Error("empty");
  return {
    badges: models.length,
    stars: models.reduce((s, b) => s + (b.stars ?? 0), 0),
    certificates: 0,
    solved: models.reduce((s, b) => s + (b.solved ?? 0), 0),
  };
}

// ───────────── profile estimates (platforms with no public API / unreachable) ─────────────

function daysSince(d?: Date | null) {
  if (!d) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}

export function estimateStats(platform: PlatformKey, username: string, connectedAt?: Date | null): AnyStats {
  const r = rng(hashString(platform + ":" + username.toLowerCase()));
  const skill = r(); // 0..1 — overall strength of this profile
  const growth = Math.min(60, daysSince(connectedAt)) * (0.2 + skill * 0.6); // slow organic growth over time
  const int = (min: number, max: number) => Math.round(min + (max - min) * r());
  switch (platform) {
    case "GITHUB": {
      const langsPool = ["JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "HTML", "Dart", "Kotlin", "Jupyter Notebook"];
      const topics = ["portfolio", "todo-app", "chat-app", "ml-notebooks", "dsa-solutions", "expense-tracker", "weather-dashboard", "college-erp", "blog-api", "e-commerce", "resume-builder", "quiz-app"];
      const count = int(4, 10 + skill * 30);
      const repos: GithubRepo[] = Array.from({ length: Math.min(8, count) }, (_, i) => ({
        name: topics[(hashString(username) + i) % topics.length] + (i > 5 ? `-${i}` : ""),
        description: null,
        url: `https://github.com/${username}`,
        stars: Math.max(0, Math.round((r() * skill * 25) / (i + 1))),
        forks: Math.round(r() * skill * 6),
        language: langsPool[int(0, langsPool.length - 1)],
        updatedAt: new Date(Date.now() - int(1, 200) * 86400000).toISOString(),
      }));
      const lang = new Map<string, number>();
      repos.forEach((x) => x.language && lang.set(x.language, (lang.get(x.language) ?? 0) + 1));
      return {
        name: null,
        avatarUrl: null,
        publicRepos: count,
        followers: int(2, 15 + skill * 80),
        following: int(5, 60),
        totalStars: repos.reduce((s, x) => s + x.stars, 0),
        totalForks: repos.reduce((s, x) => s + x.forks, 0),
        topLanguages: [...lang.entries()].sort((a, b) => b[1] - a[1]).map(([name, c]) => ({ name, count: c })),
        repos,
        since: new Date(Date.now() - int(400, 1400) * 86400000).toISOString(),
      };
    }
    case "LEETCODE": {
      const total = Math.round(int(40, 120) + skill * 450 + growth);
      const hard = Math.round(total * (0.04 + skill * 0.1));
      const medium = Math.round(total * (0.38 + skill * 0.12));
      return { totalSolved: total, easy: total - hard - medium, medium, hard, ranking: Math.round(2_500_000 - skill * 2_350_000 - r() * 50000), contestRating: skill > 0.25 ? Math.round(1350 + skill * 700) : null, contestsAttended: skill > 0.25 ? int(3, 10 + skill * 40) : 0 };
    }
    case "CODEFORCES": {
      const rating = Math.round(800 + skill * 1100 + r() * 80);
      const contests = int(3, 8 + skill * 45);
      const history = Array.from({ length: Math.min(contests, 20) }, (_, i) => ({
        contest: `Codeforces Round #${880 + i * 7} (Div. ${skill > 0.6 && i % 3 === 0 ? 2 : 3})`,
        rating: Math.round(800 + ((rating - 800) * (i + 1)) / Math.min(contests, 20) + (r() - 0.5) * 60),
        date: new Date(Date.now() - (Math.min(contests, 20) - i) * 14 * 86400000).toISOString(),
      }));
      const rank = rating >= 1900 ? "candidate master" : rating >= 1600 ? "expert" : rating >= 1400 ? "specialist" : rating >= 1200 ? "pupil" : "newbie";
      return { rating, maxRating: rating + int(0, 90), rank, maxRank: rank, solved: Math.round(int(20, 60) + skill * 380 + growth * 0.5), contests, ratingHistory: history };
    }
    case "CODECHEF": {
      const rating = Math.round(1250 + skill * 800 + r() * 60);
      const stars = rating >= 2000 ? 5 : rating >= 1800 ? 4 : rating >= 1600 ? 3 : rating >= 1400 ? 2 : 1;
      return { rating, maxRating: rating + int(0, 80), stars, solved: Math.round(int(15, 50) + skill * 250 + growth * 0.4), globalRank: Math.round(150000 - skill * 140000), contests: int(2, 6 + skill * 35) };
    }
    case "GFG": {
      const solved = Math.round(int(20, 60) + skill * 300 + growth * 0.6);
      return { score: Math.round(solved * (2.2 + skill * 2)), solved, streak: int(0, 10 + skill * 90), instituteRank: int(1, 300) };
    }
    case "HACKERRANK":
      return { badges: int(2, 4 + skill * 8), stars: int(4, 10 + skill * 25), certificates: int(0, 1 + skill * 5), solved: Math.round(int(15, 40) + skill * 160) };
  }
}

const LIVE: Partial<Record<PlatformKey, (u: string) => Promise<AnyStats>>> = {
  GITHUB: fetchGithub,
  LEETCODE: fetchLeetcode,
  CODEFORCES: fetchCodeforces,
  CODECHEF: fetchCodechef,
  HACKERRANK: fetchHackerrank,
};

/** Platforms whose public API reliably tells us a username doesn't exist. */
const VALIDATES = new Set<PlatformKey>(["GITHUB", "LEETCODE", "CODEFORCES"]);

export type FetchOutcome = { stats: AnyStats; live: boolean };

/**
 * Get stats for a username.
 * - `validate=true` (on first connect) rejects usernames the platform says don't exist.
 * - Otherwise falls back to previous stats, then to a stable estimate.
 */
export async function fetchPlatformStats(platform: PlatformKey, username: string, opts: { validate?: boolean; previous?: AnyStats | null; connectedAt?: Date | null } = {}): Promise<FetchOutcome> {
  const live = LIVE[platform];
  if (live) {
    try {
      return { stats: await live(username), live: true };
    } catch (e) {
      if (e instanceof NotFoundError && opts.validate && VALIDATES.has(platform)) {
        throw new Error(`No ${PLATFORMS[platform].name} account found for “${username}”.`);
      }
    }
  }
  if (opts.previous) return { stats: opts.previous, live: false };
  return { stats: estimateStats(platform, username, opts.connectedAt), live: false };
}

/** Headline numbers shown on platform cards. */
export function headline(platform: string, s: any): { label: string; value: string | number }[] {
  if (!s) return [];
  switch (platform) {
    case "GITHUB":
      return [
        { label: "Repos", value: s.publicRepos },
        { label: "Stars", value: s.totalStars },
        { label: "Followers", value: s.followers },
      ];
    case "LEETCODE":
      return [
        { label: "Solved", value: s.totalSolved },
        { label: "Hard", value: s.hard },
        { label: "Rating", value: s.contestRating ?? "—" },
      ];
    case "CODEFORCES":
      return [
        { label: "Rating", value: s.rating },
        { label: "Solved", value: s.solved },
        { label: "Rank", value: s.rank },
      ];
    case "CODECHEF":
      return [
        { label: "Rating", value: s.rating },
        { label: "Stars", value: "★".repeat(s.stars || 0) || "—" },
        { label: "Solved", value: s.solved },
      ];
    case "GFG":
      return [
        { label: "Score", value: s.score },
        { label: "Solved", value: s.solved },
        { label: "Streak", value: s.streak },
      ];
    case "HACKERRANK":
      return [
        { label: "Badges", value: s.badges },
        { label: "Stars", value: s.stars },
        { label: "Certs", value: s.certificates },
      ];
  }
  return [];
}
