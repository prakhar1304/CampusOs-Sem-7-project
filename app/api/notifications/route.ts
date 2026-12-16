import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [items, unread] = await Promise.all([
    db.notification.findMany({ where: { userId: s.uid }, orderBy: { createdAt: "desc" }, take: 25 }),
    db.notification.count({ where: { userId: s.uid, read: false } }),
  ]);
  return NextResponse.json({ items, unread });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body.all) await db.notification.updateMany({ where: { userId: s.uid, read: false }, data: { read: true } });
  else if (body.id) await db.notification.updateMany({ where: { id: String(body.id), userId: s.uid }, data: { read: true } });
  return NextResponse.json({ ok: true });
}
