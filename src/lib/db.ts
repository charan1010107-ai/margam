import { PrismaClient, type Prisma } from "@prisma/client";
import { getServerEnv } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  runtimePrisma?: PrismaClient;
  authPrisma?: PrismaClient;
};

/**
 * Restricted runtime Prisma client (connects as margam_runtime without BYPASSRLS).
 * Never expose this or its credentials to client bundles.
 */
export function getRuntimeDb(): PrismaClient {
  if (typeof window !== "undefined") {
    throw new Error("Database client cannot be used in browser code.");
  }
  if (!globalForPrisma.runtimePrisma) {
    const env = getServerEnv();
    globalForPrisma.runtimePrisma = new PrismaClient({
      datasources: {
        db: { url: env.DATABASE_URL },
      },
      log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.runtimePrisma;
}

/**
 * Dedicated auth Prisma client (connects as margam_auth for Better Auth tables).
 * Auth internals (accounts, tokens, verification) are isolated from runtime grants.
 */
export function getAuthDb(): PrismaClient {
  if (typeof window !== "undefined") {
    throw new Error("Auth database client cannot be used in browser code.");
  }
  if (!globalForPrisma.authPrisma) {
    const env = getServerEnv();
    globalForPrisma.authPrisma = new PrismaClient({
      datasources: {
        db: { url: env.AUTH_DATABASE_URL ?? env.DATABASE_URL },
      },
      log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.authPrisma;
}

/**
 * Executes a callback within a PostgreSQL transaction where `app.current_user_id`
 * is set transaction-locally (`is_local = true`) using parameterized SQL.
 * When the transaction ends and the connection returns to the pool, the setting
 * automatically resets so connection reuse cannot leak another user's RLS context.
 */
export async function withStudentContext<T>(
  userId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  if (!userId || typeof userId !== "string" || userId.trim().length === 0) {
    throw new Error("Valid verified userId is required for student DB context.");
  }

  const db = getRuntimeDb();
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    return fn(tx);
  });
}
