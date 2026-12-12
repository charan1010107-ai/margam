import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export interface VerifiedSession {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: string;
}

/**
 * Validates and returns the authenticated user from Better Auth's database-backed session.
 * Never trusts client-submitted user IDs or roles.
 */
export async function getVerifiedSession(): Promise<VerifiedSession | null> {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) return null;
    return {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      emailVerified: Boolean(session.user.emailVerified),
      role:
        typeof (session.user as { role?: unknown }).role === "string"
          ? ((session.user as { role?: string }).role ?? "student")
          : "student",
    };
  } catch {
    return null;
  }
}

/**
 * Allows only safe local relative return paths (prevents open redirects).
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateSingleUseToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

// Simple in-memory rate limiter for auth/consent endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) {
    return false;
  }
  bucket.count += 1;
  return true;
}
