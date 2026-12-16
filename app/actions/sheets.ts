"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/auth";
import { recomputePoints } from "@/lib/points";
import { str } from "@/lib/utils";
import type { ActionState } from "@/components/common";

type Row = { title: string; url: string | null; topic: string; difficulty: string };

function titleFromUrl(u: string) {
  try {
    const url = new URL(u);
    const parts = url.pathname.split("/").filter(Boolean);
    const slug = parts[parts.indexOf("problems") + 1] || parts.pop() || u;
    return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return u;
  }
}

function normDiff(d?: string) {
  const v = (d ?? "").trim().toUpperCase();
  return v.startsWith("E") ? "EASY" : v.startsWith("H") ? "HARD" : "MEDIUM";
}

function splitCsvLine(line: string) {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if ((ch === "," || ch === "\t") && !q) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/** Accepts: one URL per line, "Title | URL | Topic | Difficulty", or CSV rows (title,url,topic,difficulty). */
export async function parseProblems(text: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.includes("|") ? line.split("|").map((s) => s.trim()) : splitCsvLine(line);
    if (/^(title|problem|name)$/i.test(parts[0] ?? "")) continue; // header row
    const urlIdx = parts.findIndex((p) => /^https?:\/\//i.test(p));
    const url = urlIdx >= 0 ? parts[urlIdx] : null;
    const rest = parts.filter((_, i) => i !== urlIdx);
    const title = rest[0] && !/^https?:/i.test(rest[0]) ? rest[0] : url ? titleFromUrl(url) : "";
    if (!title) continue;
    const diff = rest.find((p) => /^(easy|medium|hard|e|m|h)$/i.test(p));
    const topic = rest.slice(1).find((p) => p !== diff) || "General";
    rows.push({ title: title.slice(0, 200), url, topic: topic.slice(0, 60), difficulty: normDiff(diff) });
    if (rows.length >= 500) break;
  }
  return rows;
}

export async function addTemplateSheetAction(fd: FormData) {
  const { student } = await requireStudent();
  const t = await db.sheetTemplate.findUnique({ where: { slug: str(fd, "slug") } });
  if (!t) return;
  const existing = await db.sheet.findFirst({ where: { ownerId: student.id, source: t.slug } });
  if (existing) redirect(`/student/sheets/${existing.id}`);
  const sheet = await db.sheet.create({
    data: { ownerId: student.id, name: t.name, source: t.slug, color: t.color, problems: { create: (t.problems as any[]).map((p, i) => ({ title: p.title, url: p.url, topic: p.topic, difficulty: p.difficulty, order: i })) } },
  });
  revalidatePath("/student/sheets");
  redirect(`/student/sheets/${sheet.id}`);
}

export async function createCustomSheetAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Give your sheet a name." };
  let text = str(fd, "problems");
  const sourceUrl = str(fd, "sourceUrl");
  if (sourceUrl) {
    // Google Sheets: convert any share link to a CSV export link
    const gs = sourceUrl.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
    const gid = sourceUrl.match(/[#&?]gid=(\d+)/)?.[1];
    const csvUrl = gs ? `https://docs.google.com/spreadsheets/d/${gs[1]}/export?format=csv${gid ? `&gid=${gid}` : ""}` : sourceUrl;
    try {
      const res = await fetch(csvUrl, { signal: AbortSignal.timeout(10000), cache: "no-store" });
      if (!res.ok) return { error: `Couldn't read that link (HTTP ${res.status}). Make sure the sheet is shared as "Anyone with the link".` };
      const body = await res.text();
      if (/<html/i.test(body.slice(0, 500))) {
        // a web page — pull out problem links from it
        const links = [...body.matchAll(/href="(https?:\/\/(?:leetcode\.com|www\.geeksforgeeks\.org|practice\.geeksforgeeks\.org|www\.codingninjas\.com|www\.naukri\.com\/code360|codeforces\.com|www\.codechef\.com|www\.hackerrank\.com)\/[^"#?]+)"/g)].map((m) => m[1]);
        text = [...new Set(links)].join("\n") + "\n" + text;
      } else text = body + "\n" + text;
    } catch {
      return { error: "Couldn't reach that link. Paste the problems below instead." };
    }
  }
  const rows = await parseProblems(text);
  if (!rows.length) return { error: "Add at least one problem — paste links (one per line) or Title | URL | Topic | Difficulty." };
  const sheet = await db.sheet.create({
    data: { ownerId: student.id, name, source: "CUSTOM", sourceUrl: sourceUrl || null, color: str(fd, "color") || "#fde68a", problems: { create: rows.map((r, i) => ({ ...r, order: i })) } },
  });
  revalidatePath("/student/sheets");
  redirect(`/student/sheets/${sheet.id}`);
}

async function ownProblem(problemId: string) {
  const { student } = await requireStudent();
  const p = await db.sheetProblem.findFirst({ where: { id: problemId, sheet: { ownerId: student.id } } });
  return p ? { p, student } : null;
}

export async function setProblemStatusAction(fd: FormData) {
  const r = await ownProblem(str(fd, "id"));
  if (!r) return;
  const status = str(fd, "status");
  if (!["TODO", "SOLVED", "REVISIT"].includes(status)) return;
  await db.sheetProblem.update({ where: { id: r.p.id }, data: { status, solvedAt: status === "SOLVED" ? r.p.solvedAt ?? new Date() : status === "TODO" ? null : r.p.solvedAt } });
  await recomputePoints(r.student.id);
  revalidatePath(`/student/sheets/${r.p.sheetId}`);
}

export async function saveProblemNoteAction(fd: FormData) {
  const r = await ownProblem(str(fd, "id"));
  if (!r) return;
  await db.sheetProblem.update({ where: { id: r.p.id }, data: { notes: str(fd, "notes").slice(0, 1000) || null } });
  revalidatePath(`/student/sheets/${r.p.sheetId}`);
}

export async function addProblemsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const sheet = await db.sheet.findFirst({ where: { id: str(fd, "sheetId"), ownerId: student.id }, include: { _count: { select: { problems: true } } } });
  if (!sheet) return { error: "Sheet not found." };
  const rows = await parseProblems(str(fd, "problems"));
  if (!rows.length) return { error: "Nothing to add." };
  await db.sheetProblem.createMany({ data: rows.map((r, i) => ({ ...r, sheetId: sheet.id, order: sheet._count.problems + i })) });
  revalidatePath(`/student/sheets/${sheet.id}`);
  return { ok: `Added ${rows.length} problem${rows.length > 1 ? "s" : ""}.` };
}

export async function deleteProblemAction(fd: FormData) {
  const r = await ownProblem(str(fd, "id"));
  if (!r) return;
  await db.sheetProblem.delete({ where: { id: r.p.id } });
  await recomputePoints(r.student.id);
  revalidatePath(`/student/sheets/${r.p.sheetId}`);
}

export async function deleteSheetAction(fd: FormData) {
  const { student } = await requireStudent();
  await db.sheet.deleteMany({ where: { id: str(fd, "id"), ownerId: student.id } });
  await recomputePoints(student.id);
  revalidatePath("/student/sheets");
  redirect("/student/sheets");
}
