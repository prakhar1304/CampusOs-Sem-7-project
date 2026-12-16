import { db } from "./db";
import { fetchPlatformStats, type PlatformKey } from "./platforms";
import { recomputePoints, rankOf } from "./points";
import { setSetting } from "./settings";

/** Refresh every connected platform for one student, recompute points and record a daily snapshot. */
export async function syncStudent(studentId: string) {
  const accounts = await db.platformAccount.findMany({ where: { studentId } });
  let live = 0;
  for (const acc of accounts) {
    const out = await fetchPlatformStats(acc.platform as PlatformKey, acc.username, { previous: acc.stats as any, connectedAt: acc.createdAt });
    if (out.live) live++;
    await db.platformAccount.update({ where: { id: acc.id }, data: { stats: out.stats as any, lastSynced: new Date() } });
  }
  const b = await recomputePoints(studentId);
  await db.studentProfile.update({ where: { id: studentId }, data: { lastSyncedAt: new Date() } });
  await snapshot(studentId, b.total);
  return { platforms: accounts.length, live, points: b.total };
}

/** One snapshot per student per day (updates today's if it already exists). */
export async function snapshot(studentId: string, points: number) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const s = await db.studentProfile.findUnique({ where: { id: studentId }, select: { points: true } });
  const { rank } = await rankOf(studentId, s?.points ?? points);
  const existing = await db.pointsSnapshot.findFirst({ where: { studentId, date: { gte: start } } });
  if (existing) await db.pointsSnapshot.update({ where: { id: existing.id }, data: { points, rank } });
  else await db.pointsSnapshot.create({ data: { studentId, points, rank } });
}

let running = false;

/** Sync every active student. Used by the scheduled cron job and the admin "Sync all now" button. */
export async function syncAll(trigger: "cron" | "manual" | "api" = "cron") {
  if (running) return { skipped: true as const };
  running = true;
  const started = Date.now();
  try {
    const students = await db.studentProfile.findMany({ where: { user: { active: true } }, select: { id: true } });
    let ok = 0;
    let failed = 0;
    const queue = [...students];
    const worker = async () => {
      while (queue.length) {
        const s = queue.shift()!;
        try {
          await syncStudent(s.id);
          ok++;
        } catch {
          failed++;
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const summary = `${trigger}: ${ok} synced, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`;
    await setSetting("lastSyncAt", new Date().toISOString());
    await setSetting("lastSyncSummary", summary);
    return { skipped: false as const, ok, failed, summary };
  } finally {
    running = false;
  }
}
