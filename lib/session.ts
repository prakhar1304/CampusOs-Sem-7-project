// Edge-safe session helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from "jose";

export type Role = "STUDENT" | "ADMIN" | "COMPANY";
export type Session = { uid: string; role: Role; name: string; email: string };

export const SESSION_COOKIE = "ascend_session";

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "ascend-dev-secret");

export async function signSession(s: Session) {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token?: string | null): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.uid || !payload.role) return null;
    return { uid: String(payload.uid), role: payload.role as Role, name: String(payload.name), email: String(payload.email) };
  } catch {
    return null;
  }
}

export function homeFor(role: Role) {
  return role === "ADMIN" ? "/admin" : role === "COMPANY" ? "/company" : "/student";
}
