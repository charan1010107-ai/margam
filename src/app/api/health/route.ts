import { NextResponse } from "next/server";
import { getRuntimeDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const rateLimitBackend =
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? "redis"
      : "memory";

  try {
    const db = getRuntimeDb();
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        db: "connected",
        dbLatencyMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        db: "unavailable",
        dbLatencyMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      { status: 503 }
    );
  }
}
