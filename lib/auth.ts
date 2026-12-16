import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { SESSION_COOKIE, signSession, verifySession, homeFor, type Role, type Session } from "./session";

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function checkPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(s: Session) {
  const token = await signSession(s);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

/** Ensures the caller is logged in with the given role and the account is still active. */
export async function requireRole(role: Role) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== role) redirect(homeFor(session.role));
  const user = await db.user.findUnique({ where: { id: session.uid }, select: { id: true, active: true, name: true, email: true } });
  if (!user || !user.active) redirect("/login?error=inactive");
  return session;
}

export async function requireStudent() {
  const session = await requireRole("STUDENT");
  const student = await db.studentProfile.findUnique({ where: { userId: session.uid }, include: { user: { select: { name: true, email: true } } } });
  if (!student) redirect("/login?error=profile");
  return { session, student };
}

export async function requireAdmin() {
  return requireRole("ADMIN");
}

export async function requireCompany() {
  const session = await requireRole("COMPANY");
  const company = await db.company.findUnique({ where: { userId: session.uid } });
  if (!company || company.status !== "APPROVED") redirect("/login?error=company");
  return { session, company };
}

export function generatePassword(len = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const sym = "@#$%&";
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (let i = 0; i < len - 2; i++) out += chars[bytes[i] % chars.length];
  out += sym[bytes[len - 2] % sym.length];
  out += String(bytes[len - 1] % 10);
  return out;
}
