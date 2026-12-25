import { PrismaClient } from "@prisma/client";
import { syncLiveEvents } from "../src/lib/event-sync";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional when env vars are injected
}

const connectionUrl =
  process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;

const prisma = new PrismaClient(
  connectionUrl ? { datasources: { db: { url: connectionUrl } } } : undefined
);

async function main() {
  const result = await syncLiveEvents(prisma);
  console.log("Live event sync complete:", JSON.stringify(result));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
