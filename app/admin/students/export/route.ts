import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const sp = new URL(req.url).searchParams;
  const where: Prisma.StudentProfileWhereInput = {};
  if (sp.get("branch")) where.branch = sp.get("branch")!;
  if (sp.get("batch")) where.batch = Number(sp.get("batch"));
  if (sp.get("placed") === "yes") where.placed = true;
  if (sp.get("placed") === "no") where.placed = false;
  const q = sp.get("q");
  if (q) where.OR = [{ user: { name: { contains: q, mode: "insensitive" } } }, { user: { email: { contains: q, mode: "insensitive" } } }, { rollNo: { contains: q, mode: "insensitive" } }];
  const rows = await db.studentProfile.findMany({ where, orderBy: { points: "desc" }, include: { user: { select: { name: true, email: true, active: true } } } });
  const header = ["name", "email", "rollNo", "enrollmentNo", "branch", "batch", "semester", "section", "cgpa", "backlogs", "points", "placed", "active"];
  const lines = [header.join(",")].concat(
    rows.map((s) => [s.user.name, s.user.email, s.rollNo, s.enrollmentNo, s.branch, s.batch, s.semester, s.section, s.cgpa, s.backlogs, s.points, s.placed, s.user.active].map(esc).join(",")),
  );
  return new NextResponse(lines.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ascend-students-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
