import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentOverview } from "@/lib/student-data";
import { ProfileView } from "@/components/student/ProfileView";

export default async function PeerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  if (id === student.id) redirect("/student/profile");
  const exists = await db.studentProfile.findFirst({ where: { id, user: { active: true } }, select: { id: true } });
  if (!exists) notFound();
  const o = await studentOverview(id);
  const achievements = await db.achievement.findMany({ where: { studentId: id, status: "VERIFIED" }, orderBy: { date: "desc" } });
  return (
    <div className="space-y-4">
      <Link href="/student/leaderboard" className="text-sm font-bold underline">← Leaderboard</Link>
      <ProfileView
        o={o}
        achievements={achievements}
        actions={
          <Link href={`/student/challenges?to=${id}`} className="k-btn-dark k-btn-sm">
            ⚔️ Challenge {o.s.user.name.split(" ")[0]}
          </Link>
        }
      />
    </div>
  );
}
