import fs from "node:fs";
import path from "node:path";
import { PrismaClient, PublicationStatus } from "@prisma/client";
import { z } from "zod";
import { isPublicHttpUrlSyntax } from "../src/lib/url-safety";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional in CI when env vars are injected
}

const args = process.argv.slice(2);
const typeArg = args.find((a) => a.startsWith("--type="))?.split("=")[1];
const fileArg = args.find((a) => a.startsWith("--file="))?.split("=")[1];
const dryRun = args.includes("--dry-run");

if (!typeArg || !fileArg) {
  console.error(
    "Usage: tsx scripts/import-content.ts --type=scholarships|events --file=path/to/file.csv [--dry-run]"
  );
  process.exit(1);
}

function parseCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

const baseRowSchema = z.object({
  external_id: z.string().min(1),
  version: z.coerce.number().int().positive(),
  source_url: z.string().refine(isPublicHttpUrlSyntax, "Non-public source_url"),
  source_title: z.string().min(1),
  rights_basis: z.string().min(1),
  status: z.enum(["DRAFT", "VERIFIED", "PUBLISHED", "ARCHIVED"]),
  is_sample: z.enum(["true", "false"]).transform((v) => v === "true"),
});

async function run() {
  const fullPath = path.resolve(process.cwd(), fileArg!);
  const raw = fs.readFileSync(fullPath, "utf8");
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    console.log("0 data rows found (header only). Dry-run/validation passed.");
    return;
  }

  const headers = parseCsvLine(lines[0]!);
  const errors: string[] = [];
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]!);
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] ?? "";
    });
    const base = baseRowSchema.safeParse(record);
    if (!base.success) {
      errors.push(
        `Row ${i + 1}: ${base.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ")}`
      );
      continue;
    }
    if (process.env.NODE_ENV === "production" && base.data.is_sample) {
      errors.push(`Row ${i + 1}: Sample rows are rejected in production.`);
      continue;
    }
    rows.push(record);
  }

  if (errors.length > 0) {
    console.error("Validation failed:\n" + errors.join("\n"));
    process.exit(1);
  }

  if (dryRun) {
    console.log(`Dry run passed for ${rows.length} row(s) of type=${typeArg}.`);
    return;
  }

  const url = process.env.DIRECT_MIGRATION_URL;
  if (!url) {
    console.error("DIRECT_MIGRATION_URL is required for non-dry-run imports.");
    process.exit(1);
  }

  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    await prisma.$transaction(async (tx) => {
      if (typeArg === "scholarships") {
        for (const r of rows) {
          await tx.scholarship.upsert({
            where: { externalId: r.external_id! },
            update: {
              version: Number(r.version),
              titleEn: r.title!,
              titleTe: r.title!,
              sponsor: r.sponsor!,
              states: (r.states ?? "").split("|").filter(Boolean),
              level: r.level ?? "Engineering",
              awardTerms: r.award_terms ?? "",
              eligibility: r.eligibility ?? "Check eligibility",
              documents: (r.documents ?? "").split("|").filter(Boolean),
              deadlineKind: r.deadline_kind ?? "UNKNOWN",
              closesAt: r.closes_at ? new Date(r.closes_at) : null,
              applicationUrl: r.application_url!,
              sourceTitle: r.source_title!,
              sourceUrl: r.source_url!,
              rightsBasis: r.rights_basis!,
              verifiedAt: r.verified_at ? new Date(r.verified_at) : null,
              status: r.status as PublicationStatus,
              isSample: r.is_sample === "true",
            },
            create: {
              externalId: r.external_id!,
              version: Number(r.version),
              titleEn: r.title!,
              titleTe: r.title!,
              sponsor: r.sponsor!,
              states: (r.states ?? "").split("|").filter(Boolean),
              level: r.level ?? "Engineering",
              awardTerms: r.award_terms ?? "",
              eligibility: r.eligibility ?? "Check eligibility",
              documents: (r.documents ?? "").split("|").filter(Boolean),
              deadlineKind: r.deadline_kind ?? "UNKNOWN",
              closesAt: r.closes_at ? new Date(r.closes_at) : null,
              applicationUrl: r.application_url!,
              sourceTitle: r.source_title!,
              sourceUrl: r.source_url!,
              rightsBasis: r.rights_basis!,
              verifiedAt: r.verified_at ? new Date(r.verified_at) : null,
              status: r.status as PublicationStatus,
              isSample: r.is_sample === "true",
            },
          });
        }
      }
    });
    console.log(`Imported ${rows.length} row(s) cleanly.`);
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
