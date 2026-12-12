import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional in CI
}

const emailArg = process.argv.find((a) => a.startsWith("--email="));
const roleArg = process.argv.find((a) => a.startsWith("--role="));

const email = emailArg?.split("=")[1]?.trim();
const role = roleArg?.split("=")[1]?.trim() ?? "admin";

if (!email || !["admin", "reviewer", "editor"].includes(role)) {
  console.error(
    "Usage: npx tsx --env-file=.env scripts/bootstrap-admin.ts --email=user@example.com --role=admin"
  );
  process.exit(1);
}

const url = process.env.DIRECT_MIGRATION_URL ?? process.env.AUTH_DATABASE_URL;
if (!url) {
  console.error("DIRECT_MIGRATION_URL or AUTH_DATABASE_URL is required.");
  process.exit(1);
}

const prisma = new PrismaClient({ datasources: { db: { url } } });

async function main() {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { role },
  });
  console.log(`Updated ${email} to role=${role}.`);
}

main().finally(() => prisma.$disconnect());
