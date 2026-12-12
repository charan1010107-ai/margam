import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

function isAuthorizedJob(authHeader: string | null): boolean {
  const env = getServerEnv();
  if (!env.JOB_SECRET || !authHeader?.startsWith("Bearer ")) {
    return false;
  }
  const provided = Buffer.from(authHeader.slice(7));
  const expected = Buffer.from(env.JOB_SECRET);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

export async function POST(request: Request) {
  if (!isAuthorizedJob(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const authDb = getAuthDb();

  try {
    const expiredScholarships = await authDb.scholarship.updateMany({
      where: {
        status: "PUBLISHED",
        deadlineKind: "FIXED",
        closesAt: { lt: startedAt },
      },
      data: { deadlineKind: "CLOSED" },
    });

    const expiredEvents = await authDb.eventListing.updateMany({
      where: {
        status: "PUBLISHED",
        endsAt: { lt: startedAt },
      },
      data: { status: "ARCHIVED" },
    });

    const summary = `Closed ${expiredScholarships.count} expired scholarships, archived ${expiredEvents.count} past events.`;
    await authDb.jobRunLog.create({
      data: {
        jobName: "nightly-expiry-sync",
        status: "SUCCESS",
        summary,
        startedAt,
        finishedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, summary });
  } catch {
    return NextResponse.json({ error: "Job execution failed." }, { status: 500 });
  }
}
