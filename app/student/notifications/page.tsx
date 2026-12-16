import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/utils";
import { SubmitButton } from "@/components/common";
import { KEmpty, KHeader, KTabs } from "@/components/student/ui";

export const metadata = { title: "Notifications" };

const ICON: Record<string, string> = { DRIVE: "💼", APPLICATION: "🧭", CHALLENGE: "⚔️", ACHIEVEMENT: "🏅", RESULT: "🎓", GROUP: "🤝", ANNOUNCEMENT: "📣", SYSTEM: "✨", INFO: "💬" };

async function markAllRead() {
  "use server";
  const { student } = await requireStudent();
  await db.notification.updateMany({ where: { userId: student.userId, read: false }, data: { read: true } });
  revalidatePath("/student/notifications");
}

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { student } = await requireStudent();
  const type = (await searchParams).type;
  const [items, announcements] = await Promise.all([
    db.notification.findMany({ where: { userId: student.userId, ...(type ? { type } : {}) }, orderBy: { createdAt: "desc" }, take: 100 }),
    type === "ANNOUNCEMENT" ? db.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 20 }) : Promise.resolve([]),
  ]);
  const types = ["DRIVE", "APPLICATION", "CHALLENGE", "ACHIEVEMENT", "RESULT", "GROUP", "ANNOUNCEMENT"];

  return (
    <div className="mx-auto max-w-3xl">
      <KHeader
        emoji="🔔"
        title="Notifications"
        sub="Every update from recruiters, the placement cell and your classmates."
        actions={
          <form action={markAllRead}>
            <SubmitButton className="k-btn-light k-btn-sm">Mark all read</SubmitButton>
          </form>
        }
      />
      <KTabs active={type ?? "all"} tabs={[{ key: "all", label: "All", href: "/student/notifications" }, ...types.map((t) => ({ key: t, label: `${ICON[t]} ${t[0] + t.slice(1).toLowerCase()}`, href: `/student/notifications?type=${t}` }))]} />
      {announcements.length > 0 && (
        <div className="mb-5 space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="k-card bg-k-sky p-4">
              <p className="font-display font-bold">📣 {a.title}</p>
              <p className="mt-1 text-sm">{a.body}</p>
              <p className="mt-1 text-xs font-semibold text-neutral-600">{timeAgo(a.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
      {items.length === 0 ? (
        <KEmpty emoji="📭" title="Nothing here" />
      ) : (
        <div className="k-card divide-y divide-dashed divide-neutral-300">
          {items.map((n) => {
            const body = (
              <div className={`flex gap-3 p-4 ${n.read ? "" : "bg-k-lemon/50"}`}>
                <span className="text-2xl">{ICON[n.type] ?? "💬"}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{n.title}</p>
                  <p className="text-sm text-neutral-700">{n.body}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-neutral-500">{timeAgo(n.createdAt)}</span>
              </div>
            );
            return n.link ? (
              <Link key={n.id} href={n.link} className="block hover:bg-neutral-50">{body}</Link>
            ) : (
              <div key={n.id}>{body}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
