import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "COMPANY") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const company = await db.company.findUnique({ where: { userId: session.uid } });
  if (!company || company.status !== "APPROVED") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const drive = new URL(req.url).searchParams.get("drive");
  const apps = await db.application.findMany({
    where: { status: "SELECTED", drive: { companyId: company.id }, ...(drive ? { driveId: drive } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { drive: true, student: { include: { user: { select: { name: true, email: true } } } } },
  });
  const header = ["Name", "Email", "Roll No", "Branch", "Batch", "CGPA", "Drive", "Role", "Job type", "Offer (LPA or k/month)", "Total score", "Selected on"];
  const lines = apps.map((a) =>
    [a.student.user.name, a.student.user.email, a.student.rollNo, a.student.branch, a.student.batch, a.student.cgpa, a.drive.title, a.drive.role, a.drive.jobType, a.offerCtc ?? "", a.totalScore, a.updatedAt.toISOString().slice(0, 10)].map(esc).join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${company.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-selected.csv"`,
    },
  });
}
