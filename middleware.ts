import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession, homeFor, type Role } from "./lib/session";

const AREAS: { prefix: string; role: Role }[] = [
  { prefix: "/student", role: "STUDENT" },
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/company", role: "COMPANY" },
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  // A server-side guard sent the user here because the account is no longer usable
  // (deactivated, profile missing, company not approved): drop the stale session
  // instead of bouncing back to the home page forever.
  if (pathname === "/login" && session && req.nextUrl.searchParams.has("error")) {
    const res = NextResponse.next();
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  // logged-in users skip the auth pages
  if ((pathname === "/login" || pathname === "/signup") && session) {
    return NextResponse.redirect(new URL(homeFor(session.role), req.url));
  }

  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session.role !== area.role) {
    return NextResponse.redirect(new URL(homeFor(session.role), req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/student/:path*", "/admin/:path*", "/company/:path*", "/login", "/signup"],
};
