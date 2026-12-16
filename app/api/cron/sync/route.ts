import { NextResponse } from "next/server";
import { syncAll } from "@/lib/sync";

// External trigger for the platform sync (e.g. Windows Task Scheduler / cron-job.org):
// GET /api/cron/sync?secret=<CRON_SECRET>
export async function GET(req: Request) {
  const secret = new URL(req.url).searchParams.get("secret") ?? req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const result = await syncAll("api");
  return NextResponse.json(result);
}
