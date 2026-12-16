import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACHIEVEMENT_CATEGORIES } from "@/lib/utils";
import { PageHeader, Tabs, EmptyState, Avatar } from "@/components/pro/ui";
import { AchievementReview } from "@/components/admin/AchievementReview";

export const metadata = { title: "Verifications" };

export default async function VerificationsPage({ searchParams }: { searchParams: Promise<{ tab?: string; category?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = ["PENDING", "VERIFIED", "REJECTED"].includes(sp.tab ?? "") ? sp.tab! : "PENDING";
  const [items, counts] = await Promise.all([
    db.achievement.findMany({
      where: { status: tab, ...(sp.category ? { category: sp.category } : {}) },
      orderBy: tab === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
      take: 100,
      include: { student: { include: { user: { select: { name: true } } } } },
    }),
    db.achievement.groupBy({ by: ["status"], _count: true }),
  ]);
  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;
  const href = (t: string, cat?: string) => `/admin/verifications?tab=${t}${cat ? `&category=${cat}` : ""}`;

  return (
    <div>
      <PageHeader title="Achievement verifications" description="Verify hackathons, certifications and internships students submit. Verified points count towards their rank." />
      <Tabs
        active={tab}
        tabs={[
          { key: "PENDING", label: "Pending", count: c("PENDING"), href: href("PENDING", sp.category) },
          { key: "VERIFIED", label: "Verified", count: c("VERIFIED"), href: href("VERIFIED", sp.category) },
          { key: "REJECTED", label: "Rejected", count: c("REJECTED"), href: href("REJECTED", sp.category) },
        ]}
      />
      <div className="mb-4 flex flex-wrap gap-1.5 text-xs">
        <Link href={href(tab)} className={`rounded-md px-2.5 py-1 ${!sp.category ? "bg-sb-ink text-white" : "bg-white text-sb-text ring-1 ring-sb-line hover:bg-sb-hover"}`}>All categories</Link>
        {Object.entries(ACHIEVEMENT_CATEGORIES).map(([k, v]) => (
          <Link key={k} href={href(tab, k)} className={`rounded-md px-2.5 py-1 ${sp.category === k ? "bg-sb-ink text-white" : "bg-white text-sb-text ring-1 ring-sb-line hover:bg-sb-hover"}`}>{v}</Link>
        ))}
      </div>
      {items.length === 0 ? (
        <EmptyState title={tab === "PENDING" ? "Queue is clear 🎉" : "Nothing here yet"} description={tab === "PENDING" ? "New submissions from students will show up here." : undefined} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((a) => (
            <AchievementReview
              key={a.id}
              a={a}
              student={
                <Link href={`/admin/students/${a.studentId}`} className="inline-flex items-center gap-2 text-xs font-medium text-sb-text hover:text-sb-blue">
                  <Avatar name={a.student.user.name} hue={a.student.avatarHue} size={20} /> {a.student.user.name} · {a.student.rollNo} · {a.student.branch} {a.student.batch}
                </Link>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
