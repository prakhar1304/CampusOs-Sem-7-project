import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";
import { StudentNav } from "@/components/student/StudentNav";
import { KAvatar, TierPill } from "@/components/student/ui";
import { logoutAction } from "@/app/actions/auth";

/** Updates the daily streak once per day. */
async function touchActivity(id: string, last: Date | null, streak: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDay = last ? new Date(last) : null;
  lastDay?.setHours(0, 0, 0, 0);
  if (lastDay && lastDay.getTime() === today.getTime()) return streak;
  const yesterday = today.getTime() - 86400000;
  const next = lastDay && lastDay.getTime() === yesterday ? streak + 1 : 1;
  await db.studentProfile.update({ where: { id }, data: { lastActiveAt: new Date(), streakDays: next } });
  return next;
}

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { student } = await requireStudent();
  const streak = await touchActivity(student.id, student.lastActiveAt, student.streakDays);
  const [pendingChallenges, openApps] = await Promise.all([
    db.challenge.count({ where: { opponentId: student.id, status: "ACTIVE", opponentScore: null } }),
    db.application.count({ where: { studentId: student.id, status: { in: ["APPLIED", "IN_PROCESS"] } } }),
  ]);

  return (
    <div className="k-bg min-h-screen font-round">
      <header className="sticky top-0 z-40 border-b-[1.5px] border-ink bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4">
          <Logo href="/student" />
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="k-chip hidden bg-k-peach py-1 sm:inline-flex" title="Daily streak">🔥 {streak}d</span>
            <Link href="/student/leaderboard" className="k-chip hidden bg-k-lemon py-1 sm:inline-flex" title="Your Campus OS points">
              ⚡ {student.points.toLocaleString("en-IN")} pts
            </Link>
            <TierPill points={student.points} className="hidden py-1 md:inline-flex" />
            <NotificationBell theme="k" allHref="/student/notifications" />
            <Link href="/student/profile" title={student.user.name}>
              <KAvatar name={student.user.name} hue={student.avatarHue} size={40} />
            </Link>
            <form action={logoutAction}>
              <button className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-ink bg-white shadow-neo-sm" title="Log out">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
        <div className="lg:hidden">
          <StudentNav horizontal counts={{ "/student/challenges": pendingChallenges }} />
        </div>
      </header>
      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6">
        <aside className="sticky top-[5.5rem] hidden h-[calc(100vh-7rem)] w-56 shrink-0 overflow-y-auto pr-1 scrollbar-thin lg:block">
          <StudentNav counts={{ "/student/challenges": pendingChallenges, "/student/applications": openApps }} />
        </aside>
        <main className="min-w-0 flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
