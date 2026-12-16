"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import cron from "node-cron";
import { db } from "@/lib/db";
import { requireAdmin, hashPassword, generatePassword } from "@/lib/auth";
import { isCollegeEmail, getAllowedDomains, setSetting, parseDomains } from "@/lib/settings";
import { recomputePoints } from "@/lib/points";
import { syncStudent, syncAll, snapshot } from "@/lib/sync";
import { startCron } from "@/lib/cron";
import { notify, notifyStudents } from "@/lib/notify";
import { BRANCHES, str, num } from "@/lib/utils";
import type { ActionState } from "@/components/common";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ───────────────────────── Students ─────────────────────────

async function createStudent(input: { name: string; email: string; rollNo: string; branch: string; batch: number; cgpa: number; password: string }) {
  const user = await db.user.create({
    data: {
      email: input.email,
      name: input.name,
      role: "STUDENT",
      passwordHash: await hashPassword(input.password),
      student: {
        create: {
          rollNo: input.rollNo,
          branch: input.branch,
          batch: input.batch,
          cgpa: input.cgpa,
          semester: Math.max(1, Math.min(8, 8 - (input.batch - new Date().getFullYear()) * 2)),
          avatarHue: Math.floor(Math.random() * 360),
        },
      },
    },
    include: { student: true },
  });
  await recomputePoints(user.student!.id);
  await snapshot(user.student!.id, 0);
  await notify(user.id, { title: "Welcome to Campus OS 🚀", body: "Your account was created by the placement cell. Connect your coding platforms to start earning points.", link: "/student/platforms", type: "SYSTEM" });
  return user;
}

export async function addStudentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const rollNo = str(fd, "rollNo").toUpperCase();
  const branch = str(fd, "branch");
  const batch = num(fd, "batch");
  const cgpa = num(fd, "cgpa", 0);
  const password = str(fd, "password") || generatePassword();
  if (name.length < 2) return { error: "Enter the student's name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email." };
  if (!(await isCollegeEmail(email))) return { error: `Email must be a college address (${(await getAllowedDomains()).map((d) => "@" + d).join(", ")}).` };
  if (!rollNo) return { error: "Roll number / student ID is required." };
  if (!BRANCHES.includes(branch as any)) return { error: "Choose a branch." };
  if (batch < 2020 || batch > 2035) return { error: "Enter a valid batch year." };
  if (cgpa < 0 || cgpa > 10) return { error: "CGPA must be between 0 and 10." };
  if (await db.user.findUnique({ where: { email } })) return { error: "A user with this email already exists." };
  if (await db.studentProfile.findUnique({ where: { rollNo } })) return { error: "This roll number is already registered." };
  await createStudent({ name, email, rollNo, branch, batch, cgpa, password });
  revalidatePath("/admin/students");
  return { ok: `Created ${name}. Login: ${email} · Password: ${password} (shown once — share it with the student).` };
}

export async function importStudentsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const raw = str(fd, "csv");
  const defaultPw = str(fd, "password");
  if (!raw) return { error: "Paste CSV rows first." };
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let created = 0;
  const skipped: string[] = [];
  for (const [i, line] of lines.entries()) {
    const cols = line.split(",").map((c) => c.trim());
    if (i === 0 && /name/i.test(cols[0]) && /email/i.test(cols[1] ?? "")) continue; // header
    const [name, emailRaw, rollRaw, branchRaw, batchRaw, cgpaRaw] = cols;
    const email = (emailRaw ?? "").toLowerCase();
    const rollNo = (rollRaw ?? "").toUpperCase();
    const branch = (branchRaw ?? "").toUpperCase();
    const batch = Number(batchRaw);
    const cgpa = Number(cgpaRaw ?? 0) || 0;
    const tag = `Line ${i + 1}`;
    if (!name || !EMAIL_RE.test(email) || !rollNo) { skipped.push(`${tag}: missing name/email/roll`); continue; }
    if (!(await isCollegeEmail(email))) { skipped.push(`${tag}: ${email} is not a college email`); continue; }
    if (!BRANCHES.includes(branch as any)) { skipped.push(`${tag}: unknown branch "${branchRaw}"`); continue; }
    if (!(batch >= 2020 && batch <= 2035)) { skipped.push(`${tag}: invalid batch`); continue; }
    if (await db.user.findUnique({ where: { email } })) { skipped.push(`${tag}: ${email} already exists`); continue; }
    if (await db.studentProfile.findUnique({ where: { rollNo } })) { skipped.push(`${tag}: roll ${rollNo} already exists`); continue; }
    await createStudent({ name, email, rollNo, branch, batch, cgpa: Math.min(10, Math.max(0, cgpa)), password: defaultPw || "Welcome@123" });
    created++;
  }
  revalidatePath("/admin/students");
  if (!created && skipped.length) return { error: `No students created. ${skipped.slice(0, 6).join(" · ")}${skipped.length > 6 ? ` · +${skipped.length - 6} more` : ""}` };
  return { ok: `Created ${created} student${created === 1 ? "" : "s"}, skipped ${skipped.length}. Initial password: ${defaultPw || "Welcome@123"}.${skipped.length ? " Skipped: " + skipped.slice(0, 5).join(" · ") : ""}` };
}

export async function updateStudentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const s = await db.studentProfile.findUnique({ where: { id }, include: { user: true } });
  if (!s) return { error: "Student not found." };
  const rollNo = str(fd, "rollNo").toUpperCase();
  const name = str(fd, "name");
  const branch = str(fd, "branch");
  const batch = num(fd, "batch", s.batch);
  const cgpa = num(fd, "cgpa", s.cgpa);
  const backlogs = num(fd, "backlogs", s.backlogs);
  const semester = num(fd, "semester", s.semester);
  if (!rollNo) return { error: "Student ID / roll number is required." };
  if (!BRANCHES.includes(branch as any)) return { error: "Choose a valid branch." };
  if (cgpa < 0 || cgpa > 10) return { error: "CGPA must be between 0 and 10." };
  if (backlogs < 0) return { error: "Backlogs cannot be negative." };
  if (rollNo !== s.rollNo && (await db.studentProfile.findUnique({ where: { rollNo } }))) return { error: "Another student already has this roll number." };
  await db.studentProfile.update({
    where: { id },
    data: { rollNo, enrollmentNo: str(fd, "enrollmentNo") || null, branch, batch, semester, section: str(fd, "section") || null, cgpa, backlogs, phone: str(fd, "phone") || null },
  });
  if (name && name !== s.user.name) await db.user.update({ where: { id: s.userId }, data: { name } });
  if (cgpa !== s.cgpa || backlogs !== s.backlogs) await recomputePoints(id);
  revalidatePath(`/admin/students/${id}`);
  revalidatePath("/admin/students");
  return { ok: "Student record saved." };
}

export async function toggleStudentActive(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const s = await db.studentProfile.findUnique({ where: { id }, include: { user: true } });
  if (!s) return;
  await db.user.update({ where: { id: s.userId }, data: { active: !s.user.active } });
  revalidatePath(`/admin/students/${id}`);
  revalidatePath("/admin/students");
}

export async function resetStudentPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const s = await db.studentProfile.findUnique({ where: { id }, include: { user: true } });
  if (!s) return { error: "Student not found." };
  const pw = generatePassword();
  await db.user.update({ where: { id: s.userId }, data: { passwordHash: await hashPassword(pw) } });
  return { ok: `New password for ${s.user.email}: ${pw} (shown once).` };
}

export async function syncStudentNowAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  try {
    const r = await syncStudent(id);
    revalidatePath(`/admin/students/${id}`);
    return { ok: `Synced ${r.platforms} platform${r.platforms === 1 ? "" : "s"} — now ${r.points} points.` };
  } catch (e) {
    return { error: "Sync failed: " + (e as Error).message };
  }
}

// ───────────────────────── Achievements ─────────────────────────

export async function verifyAchievement(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const points = Math.max(0, Math.round(num(fd, "points", 0)));
  const note = str(fd, "note") || null;
  const a = await db.achievement.update({ where: { id }, data: { status: "VERIFIED", points, reviewNote: note, reviewedAt: new Date() } });
  await recomputePoints(a.studentId);
  await notifyStudents([a.studentId], { title: "Achievement verified ✅", body: `“${a.title}” was verified — +${points} points.`, link: "/student/achievements", type: "ACHIEVEMENT" });
  revalidatePath("/admin/verifications");
  revalidatePath(`/admin/students/${a.studentId}`);
}

export async function rejectAchievement(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const note = str(fd, "note") || "Could not verify the proof provided.";
  const a = await db.achievement.update({ where: { id }, data: { status: "REJECTED", points: 0, reviewNote: note, reviewedAt: new Date() } });
  await recomputePoints(a.studentId);
  await notifyStudents([a.studentId], { title: "Achievement not verified", body: `“${a.title}”: ${note}`, link: "/student/achievements", type: "ACHIEVEMENT" });
  revalidatePath("/admin/verifications");
  revalidatePath(`/admin/students/${a.studentId}`);
}

// ───────────────────────── Companies ─────────────────────────

async function provisionCompanyLogin(companyId: string) {
  const c = await db.company.findUniqueOrThrow({ where: { id: companyId } });
  const pw = generatePassword();
  const hash = await hashPassword(pw);
  let userId = c.userId;
  if (userId) {
    await db.user.update({ where: { id: userId }, data: { passwordHash: hash, active: true } });
  } else {
    const existing = await db.user.findUnique({ where: { email: c.contactEmail } });
    if (existing) throw new Error("This contact email is already used by another account.");
    const u = await db.user.create({ data: { email: c.contactEmail, name: c.contactName, role: "COMPANY", passwordHash: hash } });
    userId = u.id;
  }
  await db.company.update({ where: { id: companyId }, data: { status: "APPROVED", approvedAt: c.approvedAt ?? new Date(), userId, initialPassword: pw } });
  await notify(userId, { title: "Welcome to Campus OS", body: "Your campus recruiter account is active. Create a drive and define your rounds to start hiring.", link: "/company/drives", type: "SYSTEM" });
  return pw;
}

export async function approveCompany(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  let failed: string | null = null;
  try {
    await provisionCompanyLogin(id);
  } catch (e) {
    failed = (e as Error).message;
  }
  revalidatePath("/admin/companies");
  revalidatePath("/admin", "layout");
  if (failed) redirect(`/admin/companies?tab=PENDING&error=${encodeURIComponent(failed)}`);
  redirect(`/admin/companies/${id}?approved=1`);
}

export async function rejectCompany(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const c = await db.company.update({ where: { id }, data: { status: "REJECTED" } });
  if (c.userId) await db.user.update({ where: { id: c.userId }, data: { active: false } });
  revalidatePath("/admin/companies");
  revalidatePath("/admin", "layout");
}

export async function addCompanyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  const contactName = str(fd, "contactName");
  const contactEmail = str(fd, "contactEmail").toLowerCase();
  if (!name || !contactName || !EMAIL_RE.test(contactEmail)) return { error: "Company name, contact person and a valid email are required." };
  if (await db.company.findUnique({ where: { contactEmail } })) return { error: "A company with this email already exists." };
  if (await db.user.findUnique({ where: { email: contactEmail } })) return { error: "This email is already used by another account." };
  const palette = ["#2555fb", "#ff8503", "#00b370", "#6c5ce7", "#ff08a7", "#0ea5e9", "#ef4444"];
  const c = await db.company.create({
    data: { name, contactName, contactEmail, industry: str(fd, "industry") || null, website: str(fd, "website") || null, phone: str(fd, "phone") || null, description: str(fd, "description") || null, logoColor: palette[Math.floor(Math.random() * palette.length)] },
  });
  const pw = await provisionCompanyLogin(c.id);
  revalidatePath("/admin/companies");
  return { ok: `${name} approved. Login: ${contactEmail} · Password: ${pw}` };
}

export async function resetCompanyPassword(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  await provisionCompanyLogin(id);
  revalidatePath("/admin/companies");
  revalidatePath(`/admin/companies/${id}`);
}

export async function toggleCompanyActive(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const c = await db.company.findUnique({ where: { id }, include: { user: true } });
  if (!c?.user) return;
  await db.user.update({ where: { id: c.user.id }, data: { active: !c.user.active } });
  revalidatePath("/admin/companies");
  revalidatePath(`/admin/companies/${id}`);
}

// ───────────────────────── Drives ─────────────────────────

export async function setDriveStatus(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!["OPEN", "CLOSED", "COMPLETED"].includes(status)) return;
  await db.drive.update({ where: { id }, data: { status } });
  revalidatePath("/admin/drives");
  revalidatePath(`/admin/drives/${id}`);
}

// ───────────────────────── Results ─────────────────────────

export async function createResultSetAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = str(fd, "title");
  const semester = num(fd, "semester");
  const batch = num(fd, "batch", 0) || null;
  const branch = str(fd, "branch") || null;
  const subjects = str(fd, "subjects").split(",").map((s) => s.trim()).filter(Boolean);
  const maxMarks = num(fd, "maxMarks", 100);
  if (!title) return { error: "Give the result a title." };
  if (semester < 1 || semester > 8) return { error: "Semester must be 1–8." };
  if (!subjects.length) return { error: "Add at least one subject (comma separated)." };
  if (new Set(subjects).size !== subjects.length) return { error: "Subject names must be unique." };
  if (maxMarks <= 0) return { error: "Max marks must be positive." };
  const rs = await db.resultSet.create({ data: { title, semester, batch, branch, examType: str(fd, "examType") || "SEMESTER", subjects, maxMarks } });
  redirect(`/admin/results/${rs.id}`);
}

function computeEntry(subjects: string[], maxMarks: number, marks: Record<string, number>) {
  const vals = subjects.map((s) => marks[s]).filter((v) => typeof v === "number" && !Number.isNaN(v));
  const fail = vals.some((v) => v < maxMarks * 0.33);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const sgpa = Math.round(Math.min(10, (avg / maxMarks) * 10 * 1.05) * 100) / 100;
  return { fail, sgpa };
}

export async function saveResultEntriesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const rsId = str(fd, "resultSetId");
  const rs = await db.resultSet.findUnique({ where: { id: rsId } });
  if (!rs) return { error: "Result set not found." };
  const studentIds = fd.getAll("studentId").map(String);
  let saved = 0;
  for (const sid of studentIds) {
    const marks: Record<string, number> = {};
    let any = false;
    rs.subjects.forEach((sub, i) => {
      const v = str(fd, `m_${sid}_${i}`);
      if (v !== "") {
        const n = Number(v);
        if (Number.isFinite(n)) {
          marks[sub] = Math.max(0, Math.min(rs.maxMarks, n));
          any = true;
        }
      }
    });
    const sgpaRaw = str(fd, `sgpa_${sid}`);
    const statusRaw = str(fd, `status_${sid}`);
    if (!any && !sgpaRaw) {
      await db.resultEntry.deleteMany({ where: { resultSetId: rsId, studentId: sid } });
      continue;
    }
    const auto = computeEntry(rs.subjects, rs.maxMarks, marks);
    const sgpa = sgpaRaw ? Math.min(10, Math.max(0, Number(sgpaRaw))) : rs.examType === "SEMESTER" ? auto.sgpa : null;
    const status = statusRaw === "PASS" || statusRaw === "FAIL" ? statusRaw : auto.fail ? "FAIL" : "PASS";
    await db.resultEntry.upsert({
      where: { resultSetId_studentId: { resultSetId: rsId, studentId: sid } },
      update: { marks, sgpa, status },
      create: { resultSetId: rsId, studentId: sid, marks, sgpa, status },
    });
    saved++;
  }
  revalidatePath(`/admin/results/${rsId}`);
  return { ok: `Saved ${saved} result row${saved === 1 ? "" : "s"}.` };
}

export async function importResultsCsvAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const rsId = str(fd, "resultSetId");
  const rs = await db.resultSet.findUnique({ where: { id: rsId } });
  if (!rs) return { error: "Result set not found." };
  const lines = str(fd, "csv").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { error: "Paste CSV rows first." };
  let saved = 0;
  const skipped: string[] = [];
  for (const [i, line] of lines.entries()) {
    const cols = line.split(",").map((c) => c.trim());
    if (i === 0 && /roll/i.test(cols[0])) continue;
    const rollNo = cols[0]?.toUpperCase();
    const s = rollNo ? await db.studentProfile.findUnique({ where: { rollNo } }) : null;
    if (!s) { skipped.push(`${rollNo || "line " + (i + 1)}: not found`); continue; }
    const marks: Record<string, number> = {};
    rs.subjects.forEach((sub, j) => {
      const n = Number(cols[j + 1]);
      if (cols[j + 1] !== undefined && cols[j + 1] !== "" && Number.isFinite(n)) marks[sub] = Math.max(0, Math.min(rs.maxMarks, n));
    });
    const sgpaCol = cols[rs.subjects.length + 1];
    const auto = computeEntry(rs.subjects, rs.maxMarks, marks);
    const sgpa = sgpaCol ? Math.min(10, Math.max(0, Number(sgpaCol))) : rs.examType === "SEMESTER" ? auto.sgpa : null;
    const status = auto.fail ? "FAIL" : "PASS";
    await db.resultEntry.upsert({
      where: { resultSetId_studentId: { resultSetId: rsId, studentId: s.id } },
      update: { marks, sgpa, status },
      create: { resultSetId: rsId, studentId: s.id, marks, sgpa, status },
    });
    saved++;
  }
  revalidatePath(`/admin/results/${rsId}`);
  return saved ? { ok: `Imported ${saved} rows, skipped ${skipped.length}.${skipped.length ? " " + skipped.slice(0, 5).join(" · ") : ""}` } : { error: `Nothing imported. ${skipped.slice(0, 5).join(" · ")}` };
}

export async function togglePublishResult(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const rs = await db.resultSet.findUnique({ where: { id }, include: { entries: { select: { studentId: true } } } });
  if (!rs) return;
  const publish = !rs.published;
  await db.resultSet.update({ where: { id }, data: { published: publish, publishedAt: publish ? new Date() : null } });
  if (publish && rs.entries.length) {
    await notifyStudents(
      rs.entries.map((e) => e.studentId),
      { title: `${rs.title} — results released`, body: "Your results are now available on Campus OS.", link: "/student/results", type: "RESULT" },
    );
  }
  revalidatePath("/admin/results");
  revalidatePath(`/admin/results/${id}`);
}

export async function deleteResultSet(fd: FormData) {
  await requireAdmin();
  await db.resultSet.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/results");
  redirect("/admin/results");
}

// ───────────────────────── Announcements ─────────────────────────

export async function createAnnouncementAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = str(fd, "title");
  const body = str(fd, "body");
  const kind = str(fd, "audienceKind") || "ALL";
  if (!title || !body) return { error: "Title and message are required." };
  let audience = "ALL";
  const where: { batch?: number; branch?: string; user: { active: boolean } } = { user: { active: true } };
  if (kind === "BATCH") {
    const batch = num(fd, "batch");
    if (!batch) return { error: "Choose a batch." };
    audience = `BATCH:${batch}`;
    where.batch = batch;
  } else if (kind === "BRANCH") {
    const branch = str(fd, "branch");
    if (!BRANCHES.includes(branch as any)) return { error: "Choose a branch." };
    audience = `BRANCH:${branch}`;
    where.branch = branch;
  }
  await db.announcement.create({ data: { title, body, audience } });
  const targets = await db.studentProfile.findMany({ where, select: { userId: true } });
  await notify(targets.map((t) => t.userId), { title, body, type: "ANNOUNCEMENT", link: "/student/notifications" });
  revalidatePath("/admin/announcements");
  return { ok: `Announcement sent to ${targets.length} student${targets.length === 1 ? "" : "s"}.` };
}

export async function deleteAnnouncement(fd: FormData) {
  await requireAdmin();
  await db.announcement.delete({ where: { id: str(fd, "id") } }).catch(() => {});
  revalidatePath("/admin/announcements");
}

// ───────────────────────── Settings ─────────────────────────

export async function saveGeneralSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const domains = parseDomains(str(fd, "allowedDomains"));
  const collegeName = str(fd, "collegeName");
  if (!domains.length) return { error: "Keep at least one allowed email domain." };
  if (domains.some((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d))) return { error: "Domains should look like rungta.com (no @, no spaces)." };
  if (!collegeName) return { error: "College name is required." };
  await setSetting("allowedDomains", domains.join(","));
  await setSetting("collegeName", collegeName);
  revalidatePath("/admin", "layout");
  return { ok: `Saved. Students can register with: ${domains.map((d) => "@" + d).join(", ")}` };
}

export async function saveSyncSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const enabled = fd.get("syncEnabled") === "on";
  const mode = str(fd, "mode");
  let expr: string;
  if (mode === "custom") {
    expr = str(fd, "cron");
    if (!cron.validate(expr)) return { error: `“${expr}” is not a valid cron expression.` };
  } else {
    const [h, m] = (str(fd, "time") || "02:00").split(":").map(Number);
    if (!(h >= 0 && h < 24 && m >= 0 && m < 60)) return { error: "Choose a valid time." };
    expr = `${m} ${h} * * *`;
  }
  await setSetting("syncCron", expr);
  await setSetting("syncEnabled", enabled ? "true" : "false");
  await startCron();
  revalidatePath("/admin/settings");
  return { ok: enabled ? `Platform sync scheduled: “${expr}” (Asia/Kolkata).` : "Scheduled sync turned off." };
}

export async function syncAllNowAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await syncAll("manual");
  revalidatePath("/admin", "layout");
  if (r.skipped) return { error: "A sync is already running — try again in a minute." };
  return { ok: `Done — ${r.summary}` };
}
