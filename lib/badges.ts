// Badges are derived from current data — no extra tables needed.
export type BadgeInput = {
  platforms: { platform: string; stats: any }[];
  achievementsVerified: number;
  sheetSolved: number;
  duelsWon: number;
  duelsPlayed: number;
  acceptedAnswers: number;
  groups: number;
  streakDays: number;
  rank: number;
  cgpa: number;
};

export const ALL_BADGES = [
  { id: "connected", name: "Plugged In", emoji: "🔌", desc: "Connect 3+ coding platforms", color: "#b5cae9" },
  { id: "century", name: "Century", emoji: "💯", desc: "Solve 100+ LeetCode problems", color: "#fde68a" },
  { id: "hard-hitter", name: "Hard Hitter", emoji: "🧨", desc: "Solve 25+ hard LeetCode problems", color: "#fecaca" },
  { id: "rated", name: "Rated", emoji: "📈", desc: "Reach 1400+ on Codeforces", color: "#bfdbfe" },
  { id: "builder", name: "Builder", emoji: "🛠️", desc: "Publish 10+ GitHub repositories", color: "#d9f99d" },
  { id: "starry", name: "Starry", emoji: "⭐", desc: "Earn 20+ GitHub stars", color: "#fef08a" },
  { id: "decorated", name: "Decorated", emoji: "🏅", desc: "Get 3 achievements verified", color: "#fbcfe8" },
  { id: "sheet-slayer", name: "Sheet Slayer", emoji: "📜", desc: "Solve 50 sheet problems", color: "#c9b8f5" },
  { id: "duelist", name: "Duelist", emoji: "⚔️", desc: "Win 3 P2P duels", color: "#a7f3d0" },
  { id: "mentor", name: "Mentor", emoji: "🧠", desc: "Get 3 answers accepted", color: "#fed7aa" },
  { id: "squad", name: "Squad Up", emoji: "🤝", desc: "Join a study group", color: "#ddd6fe" },
  { id: "streak", name: "On Fire", emoji: "🔥", desc: "Keep a 7-day streak", color: "#fdba74" },
  { id: "top10", name: "Top 10", emoji: "🏆", desc: "Rank in the college top 10", color: "#fcd34d" },
  { id: "scholar", name: "Scholar", emoji: "🎓", desc: "CGPA 8.5 or higher", color: "#bae6fd" },
] as const;

export function earnedBadges(b: BadgeInput) {
  const get = (p: string) => b.platforms.find((x) => x.platform === p)?.stats as any;
  const lc = get("LEETCODE");
  const cf = get("CODEFORCES");
  const gh = get("GITHUB");
  const earned = new Set<string>();
  if (b.platforms.length >= 3) earned.add("connected");
  if ((lc?.totalSolved ?? 0) >= 100) earned.add("century");
  if ((lc?.hard ?? 0) >= 25) earned.add("hard-hitter");
  if ((cf?.rating ?? 0) >= 1400) earned.add("rated");
  if ((gh?.publicRepos ?? 0) >= 10) earned.add("builder");
  if ((gh?.totalStars ?? 0) >= 20) earned.add("starry");
  if (b.achievementsVerified >= 3) earned.add("decorated");
  if (b.sheetSolved >= 50) earned.add("sheet-slayer");
  if (b.duelsWon >= 3) earned.add("duelist");
  if (b.acceptedAnswers >= 3) earned.add("mentor");
  if (b.groups >= 1) earned.add("squad");
  if (b.streakDays >= 7) earned.add("streak");
  if (b.rank > 0 && b.rank <= 10) earned.add("top10");
  if (b.cgpa >= 8.5) earned.add("scholar");
  return ALL_BADGES.map((x) => ({ ...x, earned: earned.has(x.id) }));
}
