"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireCompany, checkPassword, hashPassword } from "@/lib/auth";
import { notifyStudents } from "@/lib/notify";
import { checkEligibility } from "@/lib/eligibility";
import { BRANCHES, ROUND_TYPES, str, num } from "@/lib/utils";
import type { ActionState } from "@/components/common";

type RoundInput = { id?: string; name: string; type: string; maxScore: number; passScore: number | null; scheduledAt: string | null; description?: string | null };

function parseRounds(raw: string): RoundInput[] {
  let arr: any[] = [];
  try {
    arr = JSON.parse(raw || "[]");
  } catch {
    return [];
  }
  return arr
    .filter((r) => r && String(r.name ?? "").trim())
    .map((r) => ({
      id: r.id ? String(r.id) : undefined,
      name: String(r.name).trim().slice(0, 80),
      type: ROUND_TYPES[r.type] ? r.type : "OTHER",
      maxScore: Math.max(1, Math.round(Number(r.maxScore) || 100)),
      passScore: r.passScore === "" || r.passScore == null || Number.isNaN(Number(r.passScore)) ? null : Math.max(0, Math.round(Number(r.passScore))),
      scheduledAt: r.scheduledAt ? String(r.scheduledAt) : null,
      description: r.description ? String(r.description) : null,
    }));
}

function parseDriveFields(fd: FormData) {
  const branches = fd.getAll("branches").map(String).filter((b) => (BRANCHES as readonly string[]).includes(b));
  const batches = fd
    .getAll("batches")
    .map((b) => Number(b))
    .filter((b) => b > 2000 && b < 2100);
  const deadlineRaw = str(fd, "deadline");
  const jobType = ["FULL_TIME", "INTERNSHIP", "INTERNSHIP_PPO"].includes(str(fd, "jobType")) ? str(fd, "jobType") : "FULL_TIME";
  return {
    title: str(fd, "title"),
    role: str(fd, "role"),
    description: str(fd, "description"),
    jobType,
    ctc: num(fd, "ctc"),
    location: str(fd, "location"),
    openings: Math.max(1, Math.round(num(fd, "openings", 1))),
    minCgpa: Math.min(10, Math.max(0, num(fd, "minCgpa"))),
    maxBacklogs: Math.max(0, Math.round(num(fd, "maxBacklogs"))),
    minPoints: Math.max(0, Math.round(num(fd, "minPoints"))),
    skills: str(fd, "skills")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    branches,
    batches,
    deadline: deadlineRaw ? new Date(deadlineRaw.length <= 10 ? `${deadlineRaw}T23:59:59` : deadlineRaw) : null,
  };
}

function validateDrive(d: ReturnType<typeof parseDriveFields>) {
  if (d.title.length < 3) return "Give the drive a title.";
  if (!d.role) return "Enter the role.";
  if (!d.location) return "Enter the job location.";
  if (d.ctc <= 0) return "Enter the CTC / stipend.";
  if (!d.deadline || Number.isNaN(d.deadline.getTime())) return "Choose an application deadline.";
  if (d.description.length < 10) return "Add a short job description.";
  return null;
}

export async function createDriveAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const d = parseDriveFields(fd);
  const err = validateDrive(d);
  if (err) return { error: err };
  const rounds = parseRounds(str(fd, "rounds"));
  if (!rounds.length) return { error: "Add at least one selection round." };

  const drive = await db.drive.create({
    data: {
      companyId: company.id,
      title: d.title,
      role: d.role,
      description: d.description,
      jobType: d.jobType,
      ctc: d.ctc,
      location: d.location,
      openings: d.openings,
      minCgpa: d.minCgpa,
      maxBacklogs: d.maxBacklogs,
      minPoints: d.minPoints,
      skills: d.skills,
      branches: d.branches,
      batches: d.batches,
      deadline: d.deadline!,
      status: "OPEN",
      rounds: {
        create: rounds.map((r, i) => ({ name: r.name, type: r.type, order: i + 1, maxScore: r.maxScore, passScore: r.passScore, scheduledAt: r.scheduledAt ? new Date(r.scheduledAt) : null, description: r.description })),
      },
    },
  });

  // notify every eligible student
  const students = await db.studentProfile.findMany({ where: { user: { active: true } }, select: { id: true, cgpa: true, backlogs: true, branch: true, batch: true, points: true } });
  const eligible = students.filter((s) => checkEligibility(s, drive).eligible).map((s) => s.id);
  await notifyStudents(eligible, {
    type: "DRIVE",
    title: `New drive: ${drive.title} @ ${company.name}`,
    body: `You're eligible for ${drive.role}. Apply before ${drive.deadline.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`,
    link: `/student/openings/${drive.id}`,
  });

  revalidatePath("/company");
  revalidatePath("/company/drives");
  redirect(`/company/drives/${drive.id}?created=${eligible.length}`);
}

export async function updateDriveAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const id = str(fd, "driveId");
  const drive = await db.drive.findFirst({ where: { id, companyId: company.id }, include: { rounds: { include: { _count: { select: { results: true, currentApps: true } } } } } });
  if (!drive) return { error: "Drive not found." };
  const d = parseDriveFields(fd);
  const err = validateDrive(d);
  if (err) return { error: err };
  const status = ["OPEN", "CLOSED", "COMPLETED"].includes(str(fd, "status")) ? str(fd, "status") : drive.status;
  const rounds = parseRounds(str(fd, "rounds"));
  if (!rounds.length) return { error: "A drive needs at least one round." };

  await db.drive.update({
    where: { id },
    data: {
      title: d.title,
      role: d.role,
      description: d.description,
      jobType: d.jobType,
      ctc: d.ctc,
      location: d.location,
      openings: d.openings,
      minCgpa: d.minCgpa,
      maxBacklogs: d.maxBacklogs,
      minPoints: d.minPoints,
      skills: d.skills,
      branches: d.branches,
      batches: d.batches,
      deadline: d.deadline!,
      status,
    },
  });

  // sync rounds: update existing, create new, delete removed (only when unused)
  const keepIds = new Set(rounds.filter((r) => r.id).map((r) => r.id!));
  const kept: { id: string; name: string }[] = [];
  for (const r of drive.rounds) {
    if (!keepIds.has(r.id)) {
      if (r._count.results === 0 && r._count.currentApps === 0) await db.round.delete({ where: { id: r.id } });
      else kept.push({ id: r.id, name: r.name });
    }
  }
  let order = 1;
  for (const r of rounds) {
    const data = { name: r.name, type: r.type, maxScore: r.maxScore, passScore: r.passScore, scheduledAt: r.scheduledAt ? new Date(r.scheduledAt) : null, description: r.description, order };
    if (r.id && drive.rounds.some((x) => x.id === r.id)) await db.round.update({ where: { id: r.id }, data });
    else await db.round.create({ data: { ...data, driveId: id } });
    order++;
  }
  // rounds that couldn't be removed go at the end
  for (const r of kept) await db.round.update({ where: { id: r.id }, data: { order: order++ } });

  if (status !== drive.status && status === "CLOSED") {
    const apps = await db.application.findMany({ where: { driveId: id, status: { in: ["APPLIED", "IN_PROCESS"] } }, select: { studentId: true } });
    await notifyStudents(apps.map((a) => a.studentId), { type: "DRIVE", title: `${company.name}: applications closed`, body: `${d.title} is no longer accepting applications. Your application is still being processed.`, link: "/student/applications" });
  }

  revalidatePath(`/company/drives/${id}`);
  revalidatePath("/company/drives");
  revalidatePath("/company");
  return { ok: kept.length ? `Saved. Rounds already in use were kept: ${kept.map((k) => k.name).join(", ")}.` : "Drive updated." };
}

// ───────────── pipeline helpers ─────────────

async function loadApp(appId: string, companyId: string) {
  return db.application.findFirst({
    where: { id: appId, drive: { companyId } },
    include: { drive: { include: { rounds: { orderBy: { order: "asc" } }, company: { select: { name: true } } } }, currentRound: true },
  });
}
type LoadedApp = NonNullable<Awaited<ReturnType<typeof loadApp>>>;

async function recomputeTotal(appId: string) {
  const agg = await db.roundResult.aggregate({ where: { applicationId: appId }, _sum: { score: true } });
  await db.application.update({ where: { id: appId }, data: { totalScore: agg._sum.score ?? 0 } });
}

async function selectApp(app: LoadedApp) {
  await db.application.update({ where: { id: app.id }, data: { status: "SELECTED", currentRoundId: null, offerCtc: app.drive.ctc } });
  await db.studentProfile.update({ where: { id: app.studentId }, data: { placed: true } });
  await notifyStudents([app.studentId], {
    type: "APPLICATION",
    title: `🎉 You're selected at ${app.drive.company.name}!`,
    body: `Congratulations — you've been selected for ${app.drive.title}. The placement cell will share next steps.`,
    link: "/student/applications",
  });
}

async function rejectApp(app: LoadedApp, roundName?: string) {
  await db.application.update({ where: { id: app.id }, data: { status: "REJECTED" } });
  await notifyStudents([app.studentId], {
    type: "APPLICATION",
    title: `${app.drive.company.name}: application update`,
    body: roundName ? `You did not clear ${roundName} for ${app.drive.title}. Keep going — more drives are coming!` : `Your application for ${app.drive.title} was not taken forward this time. Keep going!`,
    link: "/student/applications",
  });
}

/** Apply an evaluation decision to the candidate's current round. */
async function evaluate(app: LoadedApp, decision: "CLEAR" | "FAIL" | "SAVE", score: number | null, remarks: string | null) {
  if (app.status === "SELECTED" || app.status === "REJECTED" || app.status === "WITHDRAWN") return "This candidate is no longer in process.";
  const rounds = app.drive.rounds;
  if (!rounds.length) return "This drive has no rounds.";
  const round = app.currentRound ?? rounds[0];
  if (score != null && (score < 0 || score > round.maxScore)) return `Score must be between 0 and ${round.maxScore}.`;

  await db.roundResult.upsert({
    where: { applicationId_roundId: { applicationId: app.id, roundId: round.id } },
    update: { score: score ?? undefined, remarks: remarks ?? undefined, status: decision === "CLEAR" ? "CLEARED" : decision === "FAIL" ? "FAILED" : "PENDING", evaluatedAt: decision === "SAVE" ? null : new Date() },
    create: { applicationId: app.id, roundId: round.id, score, remarks, status: decision === "CLEAR" ? "CLEARED" : decision === "FAIL" ? "FAILED" : "PENDING", evaluatedAt: decision === "SAVE" ? null : new Date() },
  });

  if (decision === "SAVE") {
    if (app.status === "APPLIED") await db.application.update({ where: { id: app.id }, data: { status: "IN_PROCESS", currentRoundId: round.id } });
  } else if (decision === "CLEAR") {
    const next = rounds.find((r) => r.order > round.order);
    if (next) {
      await db.application.update({ where: { id: app.id }, data: { status: "IN_PROCESS", currentRoundId: next.id } });
      await notifyStudents([app.studentId], {
        type: "APPLICATION",
        title: `${app.drive.company.name}: you cleared ${round.name} ✅`,
        body: `You're through to ${next.name} for ${app.drive.title}.${next.scheduledAt ? ` Scheduled: ${next.scheduledAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.` : ""}`,
        link: "/student/applications",
      });
    } else {
      await selectApp(app);
    }
  } else {
    await db.application.update({ where: { id: app.id }, data: { currentRoundId: round.id } });
    await rejectApp(app, round.name);
  }
  await recomputeTotal(app.id);
  return null;
}

function revalidateDrive(id: string) {
  revalidatePath(`/company/drives/${id}`);
  revalidatePath("/company/drives");
  revalidatePath("/company/selected");
  revalidatePath("/company");
}

export async function startProcessAction(fd: FormData) {
  const { company } = await requireCompany();
  const drive = await db.drive.findFirst({ where: { id: str(fd, "driveId"), companyId: company.id }, include: { rounds: { orderBy: { order: "asc" } } } });
  if (!drive || !drive.rounds.length) return;
  const first = drive.rounds[0];
  const apps = await db.application.findMany({ where: { driveId: drive.id, status: "APPLIED" }, select: { id: true, studentId: true } });
  if (!apps.length) return;
  await db.application.updateMany({ where: { id: { in: apps.map((a) => a.id) } }, data: { status: "IN_PROCESS", currentRoundId: first.id } });
  await notifyStudents(apps.map((a) => a.studentId), {
    type: "APPLICATION",
    title: `${company.name}: selection process started`,
    body: `You're in ${first.name} for ${drive.title}.${first.scheduledAt ? ` Scheduled: ${first.scheduledAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.` : ""}`,
    link: "/student/applications",
  });
  revalidateDrive(drive.id);
}

export async function evaluateAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const app = await loadApp(str(fd, "applicationId"), company.id);
  if (!app) return { error: "Application not found." };
  const decision = (["CLEAR", "FAIL", "SAVE"].includes(str(fd, "decision")) ? str(fd, "decision") : "SAVE") as "CLEAR" | "FAIL" | "SAVE";
  const scoreRaw = str(fd, "score");
  const score = scoreRaw === "" ? null : Number(scoreRaw);
  if (score != null && Number.isNaN(score)) return { error: "Score must be a number." };
  const err = await evaluate(app, decision, score, str(fd, "remarks") || null);
  if (err) return { error: err };
  revalidateDrive(app.driveId);
  return { ok: decision === "CLEAR" ? "Cleared — moved forward." : decision === "FAIL" ? "Marked as not cleared." : "Score saved." };
}

export async function selectDirectAction(fd: FormData) {
  const { company } = await requireCompany();
  const app = await loadApp(str(fd, "applicationId"), company.id);
  if (!app || app.status === "SELECTED") return;
  await selectApp(app);
  revalidateDrive(app.driveId);
}

export async function rejectAction(fd: FormData) {
  const { company } = await requireCompany();
  const app = await loadApp(str(fd, "applicationId"), company.id);
  if (!app || app.status === "REJECTED" || app.status === "SELECTED") return;
  await rejectApp(app, app.currentRound?.name);
  revalidateDrive(app.driveId);
}

export async function bulkAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const driveId = str(fd, "driveId");
  const drive = await db.drive.findFirst({ where: { id: driveId, companyId: company.id }, include: { rounds: { orderBy: { order: "asc" } } } });
  if (!drive) return { error: "Drive not found." };
  const op = str(fd, "op");
  const ids = fd.getAll("ids").map(String);
  const scoreRaw = str(fd, "score");
  const score = scoreRaw === "" ? null : Number(scoreRaw);

  if (op === "AUTO") {
    const roundId = str(fd, "roundId");
    const round = drive.rounds.find((r) => r.id === roundId);
    if (!round) return { error: "Choose the round to auto-evaluate." };
    const cut = round.passScore ?? Math.round(round.maxScore / 2);
    const apps = await db.application.findMany({ where: { driveId, status: "IN_PROCESS", currentRoundId: round.id }, include: { roundResults: { where: { roundId: round.id } } } });
    let cleared = 0;
    let failed = 0;
    let skipped = 0;
    for (const a of apps) {
      const rr = a.roundResults[0];
      if (!rr || rr.score == null) {
        skipped++;
        continue;
      }
      const full = await loadApp(a.id, company.id);
      if (!full) continue;
      const pass = rr.score >= cut;
      await evaluate(full, pass ? "CLEAR" : "FAIL", rr.score, rr.remarks);
      pass ? cleared++ : failed++;
    }
    revalidateDrive(driveId);
    return { ok: `${round.name}: ${cleared} cleared, ${failed} not cleared (cut-off ${cut}). ${skipped ? `${skipped} without a score were skipped.` : ""}` };
  }

  if (!ids.length) return { error: "Select at least one candidate." };
  if (score != null && Number.isNaN(score)) return { error: "Score must be a number." };
  let done = 0;
  for (const id of ids) {
    const app = await loadApp(id, company.id);
    if (!app || app.driveId !== driveId) continue;
    if (op === "ADVANCE") {
      if (!(await evaluate(app, "CLEAR", score, null))) done++;
    } else if (op === "FAIL") {
      if (!(await evaluate(app, "FAIL", score, null))) done++;
    } else if (op === "REJECT") {
      if (app.status !== "REJECTED" && app.status !== "SELECTED") {
        await rejectApp(app, app.currentRound?.name);
        done++;
      }
    } else if (op === "SELECT") {
      if (app.status !== "SELECTED") {
        await selectApp(app);
        done++;
      }
    } else return { error: "Choose an action." };
  }
  revalidateDrive(driveId);
  return { ok: `Updated ${done} candidate${done === 1 ? "" : "s"}.` };
}

export async function inviteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const drive = await db.drive.findFirst({ where: { id: str(fd, "driveId"), companyId: company.id, status: "OPEN" } });
  if (!drive) return { error: "Choose one of your open drives." };
  const student = await db.studentProfile.findUnique({ where: { id: str(fd, "studentId") } });
  if (!student) return { error: "Student not found." };
  const existing = await db.application.findUnique({ where: { driveId_studentId: { driveId: drive.id, studentId: student.id } } });
  if (existing) return { error: "This student has already applied to that drive." };
  const note = str(fd, "message");
  await notifyStudents([student.id], {
    type: "DRIVE",
    title: `${company.name} invited you to apply ✉️`,
    body: `${company.name} thinks you'd be a great fit for ${drive.title}.${note ? ` “${note.slice(0, 160)}”` : ""}`,
    link: `/student/openings/${drive.id}`,
  });
  return { ok: "Invitation sent — the student has been notified." };
}

export async function updateCompanyProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { company } = await requireCompany();
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Company name is required." };
  await db.company.update({
    where: { id: company.id },
    data: { name, industry: str(fd, "industry") || null, website: str(fd, "website") || null, description: str(fd, "description") || null, phone: str(fd, "phone") || null, contactName: str(fd, "contactName") || company.contactName },
  });
  if (company.userId && str(fd, "contactName")) await db.user.update({ where: { id: company.userId }, data: { name: str(fd, "contactName") } });
  revalidatePath("/company", "layout");
  return { ok: "Profile saved." };
}

export async function changeCompanyPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { session, company } = await requireCompany();
  const current = str(fd, "current");
  const next = str(fd, "next");
  const confirm = str(fd, "confirm");
  const user = await db.user.findUnique({ where: { id: session.uid } });
  if (!user || !(await checkPassword(current, user.passwordHash))) return { error: "Current password is incorrect." };
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  if (next !== confirm) return { error: "New passwords don't match." };
  if (next === current) return { error: "Choose a password different from the current one." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await db.company.update({ where: { id: company.id }, data: { initialPassword: null } });
  return { ok: "Password changed. The placement cell can no longer see your password." };
}
