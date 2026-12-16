import { db } from "./db";

export const DEFAULT_SETTINGS = {
  allowedDomains: "rungta.com",
  collegeName: "Rungta College of Engineering & Technology",
  syncCron: "0 2 * * *", // every day at 02:00
  syncEnabled: "true",
  lastSyncAt: "",
  lastSyncSummary: "",
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export async function getSetting(key: SettingKey): Promise<string> {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value ?? DEFAULT_SETTINGS[key];
}

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await db.setting.findMany();
  const out = { ...DEFAULT_SETTINGS } as Record<SettingKey, string>;
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return out;
}

export async function setSetting(key: SettingKey, value: string) {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

export function parseDomains(raw: string) {
  return raw
    .split(/[\s,]+/)
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

export async function getAllowedDomains() {
  return parseDomains(await getSetting("allowedDomains"));
}

/** College-email restriction: students and admins must use an allowed college domain. */
export async function isCollegeEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return false;
  const allowed = await getAllowedDomains();
  return allowed.some((d) => domain === d || domain.endsWith("." + d));
}
