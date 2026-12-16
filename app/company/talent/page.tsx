import Link from "next/link";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, Avatar, EmptyState } from "@/components/pro/ui";
import { tierFor } from "@/lib/points";
import { BRANCHES } from "@/lib/utils";

export const metadata = { title: "Talent" };

type SP = { q?: string; branch?: string; batch?: string; minCgpa?: string; minPoints?: string; github?: string; placed?: string; sort?: string };

export default async function TalentPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireCompany();
  const sp = await searchParams;
  const all = await db.studentProfile.findMany({
    where: { user: { active: true } },
    orderBy: { points: "desc" },
    include: { user: { select: { name: true } }, platforms: { select: { platform: true, stats: true } }, _count: { select: { achievements: { where: { status: "VERIFIED" } } } } },
  });
  // global rank by points (ties share rank)
  const rankOf = new Map<string, number>();
  all.forEach((s, i) => rankOf.set(s.id, i > 0 && all[i - 1].points === s.points ? rankOf.get(all[i - 1].id)! : i + 1));
  const batches = [...new Set(all.map((s) => s.batch))].sort();

  const q = (sp.q ?? "").trim().toLowerCase();
  let list = all.filter((s) => {
    if (q && !s.user.name.toLowerCase().includes(q) && !s.rollNo.toLowerCase().includes(q) && !(s.headline ?? "").toLowerCase().includes(q)) return false;
    if (sp.branch && s.branch !== sp.branch) return false;
    if (sp.batch && String(s.batch) !== sp.batch) return false;
    if (sp.minCgpa && s.cgpa < Number(sp.minCgpa)) return false;
    if (sp.minPoints && s.points < Number(sp.minPoints)) return false;
    if (sp.github === "1" && !s.platforms.some((p) => p.platform === "GITHUB")) return false;
    if (sp.placed === "no" && s.placed) return false;
    if (sp.placed === "yes" && !s.placed) return false;
    return true;
  });
  if (sp.sort === "cgpa") list = [...list].sort((a, b) => b.cgpa - a.cgpa);
  if (sp.sort === "lc") list = [...list].sort((a, b) => lcSolved(b) - lcSolved(a));

  return (
    <div>
      <PageHeader title="Talent" description="Every student on campus, ranked by Campus OS points — backed by live coding data, verified achievements and academics." />
      <form className="p-card-pad mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-8" action="/company/talent">
        <input name="q" defaultValue={sp.q} placeholder="Name, roll no., headline" className="p-input lg:col-span-2" />
        <select name="branch" defaultValue={sp.branch ?? ""} className="p-input">
          <option value="">All branches</option>
          {BRANCHES.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <select name="batch" defaultValue={sp.batch ?? ""} className="p-input">
          <option value="">All batches</option>
          {batches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <input name="minCgpa" type="number" step="0.1" min={0} max={10} defaultValue={sp.minCgpa} placeholder="Min CGPA" className="p-input" />
        <input name="minPoints" type="number" min={0} defaultValue={sp.minPoints} placeholder="Min points" className="p-input" />
        <select name="placed" defaultValue={sp.placed ?? ""} className="p-input">
          <option value="">Placed + unplaced</option>
          <option value="no">Not yet placed</option>
          <option value="yes">Already placed</option>
        </select>
        <select name="sort" defaultValue={sp.sort ?? ""} className="p-input">
          <option value="">Sort: points</option>
          <option value="cgpa">Sort: CGPA</option>
          <option value="lc">Sort: LeetCode solved</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-sb-text lg:col-span-2">
          <input type="checkbox" name="github" value="1" defaultChecked={sp.github === "1"} /> Has GitHub connected
        </label>
        <div className="flex gap-2 lg:col-span-6 lg:justify-end">
          <Link href="/company/talent" className="p-btn-ghost">
            Reset
          </Link>
          <button className="p-btn-primary">Apply filters</button>
        </div>
      </form>

      <p className="mb-2 text-sm text-sb-text">{list.length} students</p>
      {list.length === 0 ? (
        <EmptyState title="No students match" description="Try relaxing a filter." />
      ) : (
        <div className="p-card overflow-x-auto scrollbar-thin">
          <table className="p-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Branch · Batch</th>
                <th>CGPA</th>
                <th>Points · Tier</th>
                <th>LeetCode</th>
                <th>Codeforces</th>
                <th>GitHub</th>
                <th>Achievements</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const t = tierFor(s.points);
                const st = (p: string) => s.platforms.find((x) => x.platform === p)?.stats as any;
                const lc = st("LEETCODE");
                const cf = st("CODEFORCES");
                const gh = st("GITHUB");
                return (
                  <tr key={s.id}>
                    <td className="font-semibold text-sb-heading">#{rankOf.get(s.id)}</td>
                    <td>
                      <Link href={`/company/talent/${s.id}`} className="flex items-center gap-2.5">
                        <Avatar name={s.user.name} hue={s.avatarHue} size={32} />
                        <div className="min-w-0">
                          <p className="font-medium hover:underline">{s.user.name}</p>
                          <p className="max-w-[16rem] truncate text-xs text-sb-text">{s.headline ?? s.rollNo}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">
                      {s.branch} · {s.batch}
                    </td>
                    <td>{s.cgpa.toFixed(2)}{s.backlogs > 0 && <span className="ml-1 text-xs text-red-600">({s.backlogs} BL)</span>}</td>
                    <td className="whitespace-nowrap">
                      <span className="font-medium">{s.points}</span>
                      <span className="ml-2 rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ background: t.color + "22", color: t.color }}>
                        {t.name}
                      </span>
                    </td>
                    <td className="text-xs">{lc ? `${lc.totalSolved} solved${lc.contestRating ? ` · ${lc.contestRating}` : ""}` : "—"}</td>
                    <td className="text-xs">{cf ? `${cf.rating} · ${cf.rank}` : "—"}</td>
                    <td className="text-xs">{gh ? `${gh.publicRepos} repos · ${gh.totalStars}★` : "—"}</td>
                    <td className="text-xs">{s._count.achievements}</td>
                    <td>{s.placed ? <span className="p-badge bg-emerald-50 text-emerald-700 ring-emerald-200">Placed</span> : <span className="p-badge bg-neutral-100 text-neutral-600 ring-neutral-200">Available</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function lcSolved(s: { platforms: { platform: string; stats: unknown }[] }) {
  return ((s.platforms.find((p) => p.platform === "LEETCODE")?.stats as any)?.totalSolved as number) ?? 0;
}
