import { db } from "./db";

export type NotifyInput = { title: string; body: string; link?: string; type?: string };

export async function notify(userIds: string | string[], n: NotifyInput) {
  const ids = Array.isArray(userIds) ? userIds : [userIds];
  if (!ids.length) return;
  await db.notification.createMany({
    data: ids.map((userId) => ({ userId, title: n.title, body: n.body, link: n.link, type: n.type ?? "INFO" })),
  });
}

/** Notify a student by StudentProfile id. */
export async function notifyStudents(studentIds: string[], n: NotifyInput) {
  if (!studentIds.length) return;
  const rows = await db.studentProfile.findMany({ where: { id: { in: studentIds } }, select: { userId: true } });
  await notify(rows.map((r) => r.userId), n);
}

export async function notifyAdmins(n: NotifyInput) {
  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true }, select: { id: true } });
  await notify(admins.map((a) => a.id), n);
}
