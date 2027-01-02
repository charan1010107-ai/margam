import { NextResponse } from "next/server";
import { getAuthDb, getRuntimeDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const rateLimitBackend =
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? "redis"
      : "memory";

  try {
    const runtimeDb = getRuntimeDb();
    const authDb = getAuthDb();
    // Warm both Prisma pools (runtime + auth) so keep-alive pings prevent cold TLS handshakes
    await Promise.all([
      runtimeDb.$queryRaw`SELECT 1`,
      authDb.$queryRaw`SELECT 1`,
    ]);
    return NextResponse.json(
      {
        status: "ok",
        db: "connected",
        dbLatencyMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        db: "unavailable",
        dbLatencyMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
