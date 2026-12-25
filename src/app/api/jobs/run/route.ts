import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthDb } from "@/lib/db";
import { syncLiveEvents } from "@/lib/event-sync";
import { getServerEnv } from "@/lib/env";

function constantTimeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isAuthorizedJob(authHeader: string | null): boolean {
  if (!authHeader?.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7);
  const env = getServerEnv();

  if (env.JOB_SECRET && constantTimeMatch(token, env.JOB_SECRET)) {
    return true;
  }
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && constantTimeMatch(token, cronSecret)) {
    return true;
  }
  return false;
}

async function runMaintenanceJobs(request: Request) {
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

    const synced = await syncLiveEvents(authDb);

    const summary = `Closed ${expiredScholarships.count} expired scholarships, archived ${expiredEvents.count} past events, synced ${synced.upserted} live events (devpost:${synced.sources.devpost}, cf:${synced.sources.codeforces}, cc:${synced.sources.codechef}).`;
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

export async function GET(request: Request) {
  return runMaintenanceJobs(request);
}

export async function POST(request: Request) {
  return runMaintenanceJobs(request);
}
