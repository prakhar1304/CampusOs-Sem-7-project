import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentOverview, skillRadar } from "@/lib/student-data";
import { formatDate } from "@/lib/utils";
import { KHeader, KStat } from "@/components/student/ui";
import { TrendArea, SimpleLine, SimpleBar, Donut, SkillRadar } from "@/components/charts";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const { student } = await requireStudent();
  const o = await studentOverview(student.id);
  const lc = o.get("LEETCODE");
  const cf = o.get("CODEFORCES");
  const gh = o.get("GITHUB");

  const [sheetTopics, batchPeers, solvedTimeline] = await Promise.all([
    db.sheetProblem.groupBy({ by: ["topic", "status"], where: { sheet: { ownerId: student.id } }, _count: true }),
    db.studentProfile.findMany({ where: { batch: student.batch, user: { active: true } }, select: { points: true, cgpa: true, pointsBreakdown: true } }),
    db.sheetProblem.findMany({ where: { sheet: { ownerId: student.id }, status: "SOLVED", solvedAt: { gte: new Date(Date.now() - 30 * 86400000) } }, select: { solvedAt: true } }),
  ]);

  const trend = o.snapshots.map((s) => ({ day: formatDate(s.date, { day: "numeric", month: "short" }), points: s.points, rank: s.rank }));
  const topics = new Map<string, { topic: string; solved: number; todo: number }>();
  for (const r of sheetTopics) {
    const t = topics.get(r.topic) ?? { topic: r.topic, solved: 0, todo: 0 };
    if (r.status === "SOLVED") t.solved += r._count;
    else t.todo += r._count;
    topics.set(r.topic, t);
  }
  const topicRows = [...topics.values()].sort((a, b) => b.solved + b.todo - (a.solved + a.todo)).slice(0, 10);

  // you vs batch average per category
  const avg = (k: string) => Math.round(batchPeers.reduce((s, p) => s + (((p.pointsBreakdown as any) ?? {})[k] ?? 0), 0) / Math.max(1, batchPeers.length));
  const compare = o.breakdownRows.filter((r) => ["github", "leetcode", "codeforces", "codechef", "achievements", "sheets", "challenges", "community", "academics"].includes(r.key)).map((r) => ({ category: r.label, You: r.value, "Batch avg": avg(r.key) }));

  const days: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) days[formatDate(new Date(Date.now() - i * 86400000), { day: "numeric", month: "short" })] = 0;
  for (const s of solvedTimeline) {
    const k = formatDate(s.solvedAt!, { day: "numeric", month: "short" });
    if (k in days) days[k]++;
  }
  const activity = Object.entries(days).map(([day, solved]) => ({ day, solved }));
  const batchAvgPoints = Math.round(batchPeers.reduce((s, p) => s + p.points, 0) / Math.max(1, batchPeers.length));
  const bestRank = Math.min(...o.snapshots.map((s) => s.rank ?? Infinity));

  return (
    <div className="space-y-6">
      <KHeader emoji="📊" title="Your" highlight="analytics" sub="Track how you grow — and where to focus next." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KStat label="Percentile (college)" value={`${o.ranks.college.percentile}th`} color="bg-k-sky" />
        <KStat label="Batch rank" value={`#${o.ranks.batch.rank}`} sub={`of ${o.ranks.batch.total} in ${student.batch}`} color="bg-k-lemon" />
        <KStat label="vs batch average" value={`${student.points - batchAvgPoints >= 0 ? "+" : ""}${student.points - batchAvgPoints}`} sub={`avg ${batchAvgPoints} pts`} color="bg-k-pink" />
        <KStat label="Best rank (30d)" value={Number.isFinite(bestRank) ? `#${bestRank}` : "—"} color="bg-k-mint" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="k-card p-5">
          <h2 className="k-sub mb-2">Points over time</h2>
          <TrendArea data={trend} x="day" y="points" color="#2555fb" name="Points" />
        </div>
        <div className="k-card p-5">
          <h2 className="k-sub mb-2">Rank over time <span className="text-sm font-semibold text-neutral-500">(lower is better)</span></h2>
          <SimpleLine data={trend} x="day" lines={[{ key: "rank", color: "#ff08a7", name: "College rank" }]} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5">
          <h2 className="k-sub">Skill radar</h2>
          <SkillRadar data={skillRadar(o)} />
        </div>
        <div className="k-card p-5 xl:col-span-2">
          <h2 className="k-sub mb-2">You vs your batch</h2>
          <SimpleBar data={compare} x="category" bars={[{ key: "You", color: "#ff08a7" }, { key: "Batch avg", color: "#b5cae9" }]} height={260} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5">
          <h2 className="k-sub">LeetCode difficulty split</h2>
          {lc ? (
            <>
              <Donut data={[{ name: "Easy", value: lc.easy }, { name: "Medium", value: lc.medium }, { name: "Hard", value: lc.hard }]} colors={["#00b370", "#f59e0b", "#ef4444"]} height={200} />
              <div className="flex justify-around text-center text-sm font-bold">
                <span className="text-emerald-600">{lc.easy} easy</span>
                <span className="text-amber-600">{lc.medium} med</span>
                <span className="text-red-600">{lc.hard} hard</span>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-neutral-600">Connect LeetCode to see this.</p>
          )}
        </div>
        <div className="k-card p-5 xl:col-span-2">
          <h2 className="k-sub mb-2">Codeforces rating history</h2>
          {cf?.ratingHistory?.length ? (
            <SimpleLine data={cf.ratingHistory.map((h: any) => ({ date: formatDate(h.date, { day: "numeric", month: "short" }), rating: h.rating }))} x="date" lines={[{ key: "rating", color: "#1f8acb", name: "Rating" }]} />
          ) : (
            <p className="mt-4 text-sm text-neutral-600">No rated Codeforces contests yet.</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="k-card p-5 xl:col-span-2">
          <h2 className="k-sub mb-2">Sheet problems solved — last 30 days</h2>
          <SimpleBar data={activity} x="day" bars={[{ key: "solved", color: "#ff8503", name: "Solved" }]} height={220} />
        </div>
        <div className="k-card p-5">
          <h2 className="k-sub">GitHub languages</h2>
          {gh?.topLanguages?.length ? <Donut data={gh.topLanguages.map((l: any) => ({ name: l.name, value: l.count }))} height={220} /> : <p className="mt-4 text-sm text-neutral-600">Connect GitHub to see this.</p>}
        </div>
      </div>

      <div className="k-card p-5">
        <h2 className="k-sub mb-2">Topic coverage across your sheets</h2>
        {topicRows.length ? (
          <SimpleBar data={topicRows} x="topic" bars={[{ key: "solved", color: "#00b370", name: "Solved" }, { key: "todo", color: "#e5e7eb", name: "Remaining" }]} stacked horizontal height={Math.max(220, topicRows.length * 34)} />
        ) : (
          <p className="text-sm text-neutral-600">Add a sheet to see topic coverage.</p>
        )}
      </div>

      <div className="k-card p-5">
        <h2 className="k-sub mb-3">Points breakdown</h2>
        <table className="k-table">
          <thead>
            <tr>
              <th>Source</th>
              <th>How it’s scored</th>
              <th className="text-right">Points</th>
            </tr>
          </thead>
          <tbody>
            {o.breakdownRows.map((r) => (
              <tr key={r.key}>
                <td className="font-bold">{r.label}</td>
                <td className="text-neutral-600">{r.rule}</td>
                <td className="text-right font-display text-lg font-bold">{r.value}</td>
              </tr>
            ))}
            <tr>
              <td className="font-bold">Total</td>
              <td />
              <td className="text-right font-display text-xl font-extrabold">{student.points}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
