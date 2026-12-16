"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { checkPassword, createSession, destroySession, hashPassword } from "@/lib/auth";
import { homeFor } from "@/lib/session";
import { isCollegeEmail, getAllowedDomains } from "@/lib/settings";
import { BRANCHES, str, num } from "@/lib/utils";
import { recomputePoints } from "@/lib/points";
import { snapshot } from "@/lib/sync";
import { notify, notifyAdmins } from "@/lib/notify";
import type { ActionState } from "@/components/common";

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const next = str(fd, "next");
  if (!email || !password) return { error: "Enter your email and password." };

  const user = await db.user.findUnique({ where: { email }, include: { company: true } });
  if (!user || !(await checkPassword(password, user.passwordHash))) return { error: "Incorrect email or password." };
  if (!user.active) return { error: "This account has been deactivated. Contact the placement cell." };

  // Role-based restriction: students and college staff must sign in with a college email.
  if ((user.role === "STUDENT" || user.role === "ADMIN") && !(await isCollegeEmail(email))) {
    const domains = await getAllowedDomains();
    return { error: `Only college email addresses (${domains.map((d) => "@" + d).join(", ")}) can sign in here.` };
  }
  if (user.role === "COMPANY" && user.company?.status !== "APPROVED") return { error: "Your company account is not approved yet." };

  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession({ uid: user.id, role: user.role, name: user.name, email: user.email });
  const home = homeFor(user.role);
  redirect(next && next.startsWith(home) ? next : home);
}

export async function signupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const rollNo = str(fd, "rollNo").toUpperCase();
  const branch = str(fd, "branch");
  const batch = num(fd, "batch");

  if (name.length < 2) return { error: "Please enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!(await isCollegeEmail(email))) {
    const domains = await getAllowedDomains();
    return { error: `Use your college email — only ${domains.map((d) => "@" + d).join(", ")} addresses can register.` };
  }
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!rollNo) return { error: "Enter your college roll number / student ID." };
  if (!BRANCHES.includes(branch as any)) return { error: "Choose your branch." };
  if (batch < 2020 || batch > 2035) return { error: "Choose your graduation batch." };

  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists. Try signing in." };
  if (await db.studentProfile.findUnique({ where: { rollNo } })) return { error: "This roll number is already registered. Contact the placement cell if this is a mistake." };

  const user = await db.user.create({
    data: {
      email,
      name,
      role: "STUDENT",
      passwordHash: await hashPassword(password),
      student: { create: { rollNo, branch, batch, semester: Math.max(1, Math.min(8, 8 - (batch - new Date().getFullYear()) * 2)), avatarHue: Math.floor(Math.random() * 360), lastActiveAt: new Date(), streakDays: 1 } },
    },
    include: { student: true },
  });
  await recomputePoints(user.student!.id);
  await snapshot(user.student!.id, 0);
  await notify(user.id, { title: "Welcome to Campus OS 🚀", body: "Connect your coding platforms to start earning points and climbing the leaderboard.", link: "/student/platforms", type: "SYSTEM" });
  await notifyAdmins({ title: "New student registered", body: `${name} (${rollNo}, ${branch} ${batch}) joined Campus OS.`, link: "/admin/students", type: "SYSTEM" });

  await createSession({ uid: user.id, role: "STUDENT", name: user.name, email: user.email });
  redirect("/student?welcome=1");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

/** Public form on /partners for companies that want to recruit. The college admin approves it. */
export async function companyApplyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name");
  const contactName = str(fd, "contactName");
  const contactEmail = str(fd, "contactEmail").toLowerCase();
  if (!name || !contactName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return { error: "Company name, contact person and a valid email are required." };
  if (await db.company.findUnique({ where: { contactEmail } })) return { error: "A request with this email already exists. The placement cell will contact you." };
  if (await db.user.findUnique({ where: { email: contactEmail } })) return { error: "This email is already in use." };
  const palette = ["#2555fb", "#ff8503", "#00b370", "#6c5ce7", "#ff08a7", "#0ea5e9", "#ef4444"];
  await db.company.create({
    data: {
      name,
      contactName,
      contactEmail,
      industry: str(fd, "industry") || null,
      website: str(fd, "website") || null,
      phone: str(fd, "phone") || null,
      description: str(fd, "description") || null,
      logoColor: palette[Math.floor(Math.random() * palette.length)],
    },
  });
  await notifyAdmins({ title: "New company request", body: `${name} wants to recruit from campus.`, link: "/admin/companies?tab=PENDING", type: "SYSTEM" });
  return { ok: "Thanks! Your request was sent to the placement cell. Once approved, you’ll receive your login email and password from the college." };
}
