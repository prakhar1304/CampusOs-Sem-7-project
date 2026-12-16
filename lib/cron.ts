import cron, { type ScheduledTask } from "node-cron";
import { getSettings } from "./settings";
import { syncAll } from "./sync";

const g = globalThis as unknown as { __ascendCron?: ScheduledTask | null; __ascendCronExpr?: string };

/** (Re)schedule the daily platform sync from the admin settings. Safe to call repeatedly. */
export async function startCron() {
  try {
    const s = await getSettings();
    g.__ascendCron?.stop();
    g.__ascendCron = null;
    if (s.syncEnabled !== "true" || !cron.validate(s.syncCron)) {
      console.log("[ascend] scheduled sync disabled");
      return;
    }
    g.__ascendCron = cron.schedule(
      s.syncCron,
      () => {
        syncAll("cron")
          .then((r) => console.log("[ascend] scheduled sync", r))
          .catch((e) => console.error("[ascend] scheduled sync failed", e));
      },
      { timezone: "Asia/Kolkata" },
    );
    g.__ascendCronExpr = s.syncCron;
    console.log(`[ascend] platform sync scheduled: "${s.syncCron}" (Asia/Kolkata)`);
  } catch (e) {
    console.error("[ascend] could not start cron (is the database running?)", (e as Error).message);
  }
}

export function cronStatus() {
  return { active: !!g.__ascendCron, expr: g.__ascendCronExpr ?? null };
}
