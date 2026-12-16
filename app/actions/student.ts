"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStudent, checkPassword, hashPassword } from "@/lib/auth";
import { fetchPlatformStats, PLATFORMS, type PlatformKey } from "@/lib/platforms";
import { recomputePoints, suggestedAchievementPoints } from "@/lib/points";
import { syncStudent, snapshot } from "@/lib/sync";
import { checkEligibility } from "@/lib/eligibility";
import { notify, notifyAdmins } from "@/lib/notify";
import { ACHIEVEMENT_CATEGORIES, str, num } from "@/lib/utils";
import type { ActionState } from "@/components/common";

// ───────────── platforms ─────────────

export async function connectPlatformAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const platform = str(fd, "platform") as PlatformKey;
  let username = str(fd, "username");
  if (!(platform in PLATFORMS)) return { error: "Unknown platform." };
  // accept pasted profile URLs too
  username = username.replace(/\/+$/, "").split("/").pop()!.replace(/^@/, "");
  if (!/^[A-Za-z0-9_.-]{1,40}$/.test(username)) return { error: "Enter a valid username." };

  const existing = await db.platformAccount.findUnique({ where: { studentId_platform: { studentId: student.id, platform } } });
  try {
    const sameUser = existing?.username.toLowerCase() === username.toLowerCase();
    const out = await fetchPlatformStats(platform, username, { validate: true, previous: sameUser ? (existing?.stats as any) : null, connectedAt: sameUser ? existing?.createdAt : new Date() });
    await db.platformAccount.upsert({
      where: { studentId_platform: { studentId: student.id, platform } },
      update: { username, stats: out.stats as any, lastSynced: new Date(), ...(sameUser ? {} : { createdAt: new Date() }) },
      create: { studentId: student.id, platform, username, stats: out.stats as any, lastSynced: new Date() },
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  const b = await recomputePoints(student.id);
  await snapshot(student.id, b.total);
  revalidatePath("/student", "layout");
  return { ok: `${PLATFORMS[platform].name} connected as @${username}. Your score is now ${b.total} points.` };
}

export async function disconnectPlatformAction(fd: FormData) {
  const { student } = await requireStudent();
  await db.platformAccount.deleteMany({ where: { studentId: student.id, platform: str(fd, "platform") } });
  await recomputePoints(student.id);
  revalidatePath("/student", "layout");
}

export async function refreshPlatformsAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const before = student.points;
  const r = await syncStudent(student.id);
  revalidatePath("/student", "layout");
  if (!r.platforms) return { error: "Connect at least one platform first." };
  const diff = r.points - before;
  return { ok: `Synced ${r.platforms} platform${r.platforms > 1 ? "s" : ""}. ${diff > 0 ? `+${diff} points 🎉` : diff < 0 ? `${diff} points` : "Points unchanged."}` };
}

// ───────────── achievements ─────────────

export async function addAchievementAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const title = str(fd, "title");
  const category = str(fd, "category");
  const level = str(fd, "level") || "COLLEGE";
  if (title.length < 3) return { error: "Give your achievement a title." };
  if (!(category in ACHIEVEMENT_CATEGORIES)) return { error: "Choose a category." };
  const proofUrl = str(fd, "proofUrl");
  if (proofUrl && !/^https?:\/\//.test(proofUrl)) return { error: "Proof link must start with http:// or https://" };
  const date = str(fd, "date");
  await db.achievement.create({
    data: { studentId: student.id, title, category, level, position: str(fd, "position") || null, description: str(fd, "description") || null, proofUrl: proofUrl || null, date: date ? new Date(date) : new Date() },
  });
  await notifyAdmins({ title: "Achievement awaiting verification", body: `${student.user.name}: ${title}`, link: "/admin/verifications", type: "ACHIEVEMENT" });
  revalidatePath("/student/achievements");
  return { ok: `Submitted! Worth about ${suggestedAchievementPoints(category, level, str(fd, "position"))} points once the placement cell verifies it.` };
}

export async function deleteAchievementAction(fd: FormData) {
  const { student } = await requireStudent();
  await db.achievement.deleteMany({ where: { id: str(fd, "id"), studentId: student.id, status: { not: "VERIFIED" } } });
  revalidatePath("/student/achievements");
}

// ───────────── openings / applications ─────────────

export async function applyAction(fd: FormData) {
  const { student } = await requireStudent();
  const driveId = str(fd, "driveId");
  const drive = await db.drive.findUnique({ where: { id: driveId }, include: { company: true } });
  if (!drive) return;
  const e = checkEligibility(student, drive);
  if (!e.canApply) return;
  const existing = await db.application.findUnique({ where: { driveId_studentId: { driveId, studentId: student.id } } });
  if (existing && existing.status !== "WITHDRAWN") return;
  if (existing) await db.application.update({ where: { id: existing.id }, data: { status: "APPLIED", appliedAt: new Date(), currentRoundId: null } });
  else await db.application.create({ data: { driveId, studentId: student.id } });
  await notify(student.userId, { title: `Applied to ${drive.company.name} ✅`, body: `Your application for ${drive.title} was submitted. We'll notify you at every round.`, link: "/student/applications", type: "APPLICATION" });
  if (drive.company.userId) await notify(drive.company.userId, { title: "New applicant", body: `${student.user.name} (${student.branch}, ${student.cgpa} CGPA) applied to ${drive.title}.`, link: `/company/drives/${drive.id}`, type: "APPLICATION" });
  revalidatePath("/student/openings");
  revalidatePath(`/student/openings/${driveId}`);
  revalidatePath("/student/applications");
}

export async function withdrawAction(fd: FormData) {
  const { student } = await requireStudent();
  await db.application.updateMany({ where: { id: str(fd, "id"), studentId: student.id, status: "APPLIED" }, data: { status: "WITHDRAWN" } });
  revalidatePath("/student/applications");
  revalidatePath("/student/openings");
}

// ───────────── profile ─────────────

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const url = (k: string) => {
    const v = str(fd, k);
    return v && /^https?:\/\//.test(v) ? v : null;
  };
  await db.studentProfile.update({
    where: { id: student.id },
    data: { headline: str(fd, "headline") || null, bio: str(fd, "bio") || null, phone: str(fd, "phone") || null, linkedinUrl: url("linkedinUrl"), resumeUrl: url("resumeUrl"), avatarHue: Math.max(0, Math.min(359, num(fd, "avatarHue", student.avatarHue))) },
  });
  const name = str(fd, "name");
  if (name.length >= 2) await db.user.update({ where: { id: student.userId }, data: { name } });
  revalidatePath("/student", "layout");
  return { ok: "Profile saved." };
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const user = await db.user.findUniqueOrThrow({ where: { id: student.userId } });
  if (!(await checkPassword(str(fd, "current"), user.passwordHash))) return { error: "Current password is incorrect." };
  const next = str(fd, "next");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  return { ok: "Password updated." };
}
