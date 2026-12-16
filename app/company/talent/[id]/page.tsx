import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Star, GitFork, Mail, Linkedin, FileText } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, Avatar, StatusBadge, StatCard } from "@/components/pro/ui";
import { ActionForm, SubmitButton } from "@/components/common";
import { SimpleBar, SimpleLine, Donut } from "@/components/charts";
import { inviteAction } from "@/app/actions/company";
import { POINT_RULES, tierFor, rankOf } from "@/lib/points";
import { PLATFORMS, headline, type PlatformKey } from "@/lib/platforms";
import { BRANCH_NAMES, ACHIEVEMENT_CATEGORIES, formatDate, ctcLabel } from "@/lib/utils";

export const metadata = { title: "Student profile" };

export default async function TalentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { company } = await requireCompany();
  const { id } = await params;
  const s = await db.studentProfile.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, active: true } },
      platforms: { orderBy: { platform: "asc" } },
      achievements: { where: { status: "VERIFIED" }, orderBy: { date: "desc" } },
      results: { where: { resultSet: { published: true } }, include: { resultSet: true }, orderBy: { resultSet: { semester: "desc" } } },
      applications: { where: { drive: { companyId: company.id } }, include: { drive: true, currentRound: true } },
    },
  });
  if (!s || !s.user.active) notFound();

  const [overall, batchRank, openDrives, sheetSolved] = await Promise.all([
    rankOf(s.id, s.points),
    rankOf(s.id, s.points, { batch: s.batch }),
    db.drive.findMany({ where: { companyId: company.id, status: "OPEN" }, select: { id: true, title: true } }),
    db.sheetProblem.count({ where: { sheet: { ownerId: s.id }, status: "SOLVED" } }),
  ]);
  const tier = tierFor(s.points);
  const breakdown = (s.pointsBreakdown ?? {}) as Record<string, number>;
  const stats = (p: string) => s.platforms.find((x) => x.platform === p)?.stats as any;
  const gh = stats("GITHUB");
  const lc = stats("LEETCODE");
  const cf = stats("CODEFORCES");
  const appliedIds = new Set(s.applications.map((a) => a.driveId));
  const invitable = openDrives.filter((d) => !appliedIds.has(d.id));

  return (
    <div>
      <PageHeader back={{ href: "/company/talent", label: "Talent" }} title={s.user.name} description={s.headline ?? undefined} />

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        {/* left column */}
        <div className="space-y-5">
          <div className="p-card-pad">
            <div className="flex items-center gap-3">
              <Avatar name={s.user.name} hue={s.avatarHue} size={56} />
              <div>
                <p className="font-semibold">{s.user.name}</p>
                <p className="text-xs text-sb-text">{s.rollNo}</p>
                <span className="mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ background: tier.color + "22", color: tier.color }}>
                  {tier.emoji} {tier.name}
                </span>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-sb-text">Branch</dt>
              <dd className="font-medium">{BRANCH_NAMES[s.branch] ?? s.branch}</dd>
              <dt className="text-sb-text">Batch / Sem</dt>
              <dd className="font-medium">
                {s.batch} · Sem {s.semester}
              </dd>
              <dt className="text-sb-text">CGPA</dt>
              <dd className="font-medium">{s.cgpa.toFixed(2)}</dd>
              <dt className="text-sb-text">Backlogs</dt>
              <dd className={s.backlogs ? "font-medium text-red-600" : "font-medium"}>{s.backlogs}</dd>
              <dt className="text-sb-text">Placement</dt>
              <dd>{s.placed ? <StatusBadge status="SELECTED" label="Placed" /> : <StatusBadge status="OPEN" label="Available" />}</dd>
            </dl>
            <div className="mt-4 space-y-1.5 border-t border-sb-line pt-4 text-sm">
              <a href={`mailto:${s.user.email}`} className="flex items-center gap-2 text-sb-blue hover:underline">
                <Mail size={14} /> {s.user.email}
              </a>
              {s.linkedinUrl && (
                <a href={s.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sb-blue hover:underline">
                  <Linkedin size={14} /> LinkedIn
                </a>
              )}
              {s.resumeUrl && (
                <a href={s.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sb-blue hover:underline">
                  <FileText size={14} /> Resume
                </a>
              )}
            </div>
            {s.bio && <p className="mt-4 text-sm text-sb-text">{s.bio}</p>}
          </div>

          <div className="p-card-pad">
            <h2 className="p-h2">Invite to apply</h2>
            {invitable.length === 0 ? (
              <p className="mt-1 text-sm text-sb-text">{openDrives.length ? "This student already applied to all your open drives." : "You have no open drives."}</p>
            ) : (
              <ActionForm action={inviteAction} className="mt-3 space-y-2">
                <input type="hidden" name="studentId" value={s.id} />
                <select name="driveId" className="p-input">
                  {invitable.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
                <textarea name="message" rows={2} className="p-input" placeholder="Optional note (e.g. loved your GitHub projects!)" />
                <SubmitButton className="p-btn-blue w-full" pendingText="Sending…">
                  Send invitation
                </SubmitButton>
              </ActionForm>
            )}
          </div>

          {s.applications.length > 0 && (
            <div className="p-card-pad">
              <h2 className="p-h2">Applications to {company.name}</h2>
              <ul className="mt-3 space-y-2">
                {s.applications.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/company/drives/${a.driveId}`} className="truncate hover:underline">
                      {a.drive.title}
                      <span className="block text-xs text-sb-text">{a.status === "IN_PROCESS" && a.currentRound ? a.currentRound.name : a.offerCtc ? ctcLabel(a.offerCtc, a.drive.jobType) : ""}</span>
                    </Link>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* right column */}
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Campus OS points" value={s.points} hint={`${tier.name} tier`} />
            <StatCard label="College rank" value={`#${overall.rank}`} hint={`of ${overall.total} · top ${Math.max(1, 100 - overall.percentile)}%`} tone="purple" />
            <StatCard label={`Batch ${s.batch} rank`} value={`#${batchRank.rank}`} hint={`of ${batchRank.total}`} tone="green" />
            <StatCard label="Sheet problems solved" value={sheetSolved} tone="amber" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="p-card-pad">
              <h2 className="p-h2">Points breakdown</h2>
              <Donut data={POINT_RULES.map((r) => ({ name: r.label, value: breakdown[r.key] ?? 0 }))} height={200} />
              <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {POINT_RULES.filter((r) => (breakdown[r.key] ?? 0) > 0).map((r) => (
                  <li key={r.key} className="flex justify-between">
                    <span className="text-sb-text">{r.label}</span>
                    <span className="font-medium">{breakdown[r.key]}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-card-pad">
              <h2 className="p-h2">Coding platforms</h2>
              {s.platforms.length === 0 && <p className="mt-2 text-sm text-sb-text">No platforms connected.</p>}
              <div className="mt-3 space-y-2.5">
                {s.platforms.map((p) => {
                  const meta = PLATFORMS[p.platform as PlatformKey];
                  return (
                    <div key={p.id} className="flex items-center gap-3 rounded-lg border border-sb-line px-3 py-2">
                      <span className="h-8 w-1.5 rounded-full" style={{ background: meta?.color ?? "#999" }} />
                      <div className="min-w-0 flex-1">
                        <a href={meta?.url(p.username)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-medium hover:underline">
                          {meta?.name ?? p.platform} <ExternalLink size={11} />
                        </a>
                        <p className="truncate text-xs text-sb-text">@{p.username}</p>
                      </div>
                      <div className="flex gap-3 text-right">
                        {headline(p.platform, p.stats).map((h) => (
                          <div key={h.label}>
                            <p className="text-sm font-semibold capitalize">{h.value}</p>
                            <p className="text-[10px] text-sb-text">{h.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {(lc || cf) && (
            <div className="grid gap-5 lg:grid-cols-2">
              {lc && (
                <div className="p-card-pad">
                  <h2 className="p-h2">LeetCode · {lc.totalSolved} solved</h2>
                  <SimpleBar
                    data={[
                      { level: "Easy", solved: lc.easy },
                      { level: "Medium", solved: lc.medium },
                      { level: "Hard", solved: lc.hard },
                    ]}
                    x="level"
                    bars={[{ key: "solved", color: "#ffa116", name: "Solved" }]}
                    height={200}
                  />
                  <p className="text-xs text-sb-text">
                    Contest rating: {lc.contestRating ?? "—"} · {lc.contestsAttended} contests{lc.ranking ? ` · global rank ${Number(lc.ranking).toLocaleString("en-IN")}` : ""}
                  </p>
                </div>
              )}
              {cf && (
                <div className="p-card-pad">
                  <h2 className="p-h2">
                    Codeforces · {cf.rating} <span className="text-sm font-normal capitalize text-sb-text">({cf.rank}, max {cf.maxRating})</span>
                  </h2>
                  {cf.ratingHistory?.length ? (
                    <SimpleLine data={cf.ratingHistory.map((h: any) => ({ date: formatDate(h.date, { month: "short", year: "2-digit" }), rating: h.rating }))} x="date" lines={[{ key: "rating", color: "#1f8acb", name: "Rating" }]} height={200} />
                  ) : (
                    <p className="mt-2 text-sm text-sb-text">No rated contests yet.</p>
                  )}
                  <p className="text-xs text-sb-text">
                    {cf.solved} problems solved · {cf.contests} contests
                  </p>
                </div>
              )}
            </div>
          )}

          {gh && (
            <div className="p-card-pad">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="p-h2">GitHub · {gh.publicRepos} repositories</h2>
                <div className="flex flex-wrap gap-1.5">
                  {(gh.topLanguages ?? []).map((l: any) => (
                    <span key={l.name} className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs">
                      {l.name} · {l.count}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {(gh.repos ?? []).slice(0, 8).map((r: any) => (
                  <a key={r.name} href={r.url} target="_blank" rel="noreferrer" className="rounded-lg border border-sb-line p-3 hover:bg-neutral-50">
                    <p className="flex items-center gap-1 text-sm font-medium text-sb-blue">
                      {r.name} <ExternalLink size={11} />
                    </p>
                    {r.description && <p className="mt-0.5 line-clamp-2 text-xs text-sb-text">{r.description}</p>}
                    <p className="mt-2 flex items-center gap-3 text-xs text-sb-text">
                      {r.language && <span>{r.language}</span>}
                      <span className="flex items-center gap-0.5">
                        <Star size={11} /> {r.stars}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <GitFork size={11} /> {r.forks}
                      </span>
                      <span>updated {formatDate(r.updatedAt)}</span>
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="p-card overflow-hidden">
            <div className="px-5 py-4">
              <h2 className="p-h2">Verified achievements</h2>
            </div>
            {s.achievements.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-sb-text">No verified achievements yet.</p>
            ) : (
              <table className="p-table">
                <thead>
                  <tr>
                    <th>Achievement</th>
                    <th>Category</th>
                    <th>Level</th>
                    <th>Date</th>
                    <th className="text-right">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {s.achievements.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <p className="font-medium">{a.title}</p>
                        {a.position && <p className="text-xs text-sb-text">{a.position}</p>}
                      </td>
                      <td>{ACHIEVEMENT_CATEGORIES[a.category] ?? a.category}</td>
                      <td className="capitalize">{a.level.toLowerCase()}</td>
                      <td>{formatDate(a.date)}</td>
                      <td className="text-right font-medium">{a.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="p-card overflow-hidden">
            <div className="px-5 py-4">
              <h2 className="p-h2">Published academic results</h2>
            </div>
            {s.results.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-sb-text">No published results.</p>
            ) : (
              s.results.map((r) => {
                const marks = (r.marks ?? {}) as Record<string, number>;
                return (
                  <div key={r.id} className="border-t border-sb-line px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{r.resultSet.title}</p>
                      <div className="flex items-center gap-2">
                        {r.sgpa != null && <span className="text-sm font-semibold">SGPA {r.sgpa.toFixed(2)}</span>}
                        <StatusBadge status={r.status} />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Object.entries(marks).map(([sub, m]) => (
                        <span key={sub} className="rounded-md bg-neutral-50 px-2 py-1 text-xs ring-1 ring-sb-line">
                          {sub}: <b>{m}</b>/{r.resultSet.maxMarks}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
