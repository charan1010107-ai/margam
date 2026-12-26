import fs from "node:fs";
import path from "node:path";
import { PrismaClient, Subject } from "@prisma/client";
import { z } from "zod";

const dbUrl = process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

const questionSchema = z.object({
  qNum: z.number().int().positive(),
  subject: z.enum(["MATHS", "PHYSICS", "CHEMISTRY"]),
  chapterEn: z.string().min(1),
  difficulty: z.enum(["Easy", "Moderate", "Hard"]).default("Moderate"),
  sourceTitle: z.string().min(1),
  stemEn: z.string().min(1),
  options: z
    .array(
      z.object({
        id: z.enum(["a", "b", "c", "d"]),
        textEn: z.string().min(1),
      })
    )
    .length(4),
  correctOptionId: z.enum(["a", "b", "c", "d"]),
  explanationEn: z.string().min(1),
});

interface ShiftConfig {
  file: string;
  externalId: string;
  titleEn: string;
  titleTe: string;
  slug: string;
}

const SHIFTS: ShiftConfig[] = [
  {
    file: "2-may-shift-1.json",
    externalId: "tg-eapcet-2025-shift-2-may-s1",
    titleEn: "TG EAPCET 2 May 2025 Shift 1",
    titleTe: "TG EAPCET 2 మే 2025 షిఫ్ట్ 1",
    slug: "tg-2025-0502-s1",
  },
  {
    file: "2-may-shift-2.json",
    externalId: "tg-eapcet-2025-shift-2-may-s2",
    titleEn: "TG EAPCET 2 May 2025 Shift 2",
    titleTe: "TG EAPCET 2 మే 2025 షిఫ్ట్ 2",
    slug: "tg-2025-0502-s2",
  },
  {
    file: "3-may-shift-1.json",
    externalId: "tg-eapcet-2025-shift-3-may-s1",
    titleEn: "TG EAPCET 3 May 2025 Shift 1",
    titleTe: "TG EAPCET 3 మే 2025 షిఫ్ట్ 1",
    slug: "tg-2025-0503-s1",
  },
  {
    file: "3-may-shift-2.json",
    externalId: "tg-eapcet-2025-shift-3-may-s2",
    titleEn: "TG EAPCET 3 May 2025 Shift 2",
    titleTe: "TG EAPCET 3 మే 2025 షిఫ్ట్ 2",
    slug: "tg-2025-0503-s2",
  },
  {
    file: "4-may-shift-1.json",
    externalId: "tg-eapcet-2025-shift-4-may-s1",
    titleEn: "TG EAPCET 4 May 2025 Shift 1 (Physics & Chemistry)",
    titleTe: "TG EAPCET 4 మే 2025 షిఫ్ట్ 1 (భౌతిక & రసాయన శాస్త్రం)",
    slug: "tg-2025-0504-s1",
  },
];

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function slugify(subject: Subject, name: string): string {
  const prefix =
    subject === "MATHS" ? "math" : subject === "PHYSICS" ? "phys" : "chem";
  return `${prefix}-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const dataDir = path.resolve(process.cwd(), "prisma/data/tg-eapcet-2025");

  const lessonDefs = await prisma.testDefinition.findMany({
    where: { externalId: { startsWith: "lesson-" }, chapterId: { not: null } },
    select: { subject: true, chapterId: true, titleEn: true, titleTe: true },
  });

  const chaptersBySubject = new Map<
    Subject,
    Array<{ chapterId: string; titleEn: string; titleTe: string; norm: string }>
  >();

  for (const def of lessonDefs) {
    if (!def.subject || !def.chapterId) continue;
    const list = chaptersBySubject.get(def.subject) ?? [];
    list.push({
      chapterId: def.chapterId,
      titleEn: def.titleEn,
      titleTe: def.titleTe,
      norm: normalize(def.titleEn),
    });
    chaptersBySubject.set(def.subject, list);
  }

  function resolveChapter(subject: Subject, rawChapter: string) {
    const norm = normalize(rawChapter);
    const list = chaptersBySubject.get(subject) ?? [];
    const exact = list.find((c) => c.norm === norm);
    if (exact) return exact;
    const partial = list.find(
      (c) => c.norm.includes(norm) || norm.includes(c.norm)
    );
    if (partial) return partial;
    return {
      chapterId: slugify(subject, rawChapter),
      titleEn: rawChapter,
      titleTe: rawChapter,
      norm,
    };
  }

  let totalImported = 0;

  for (const shift of SHIFTS) {
    const filePath = path.join(dataDir, shift.file);
    if (!fs.existsSync(filePath)) {
      console.log(`Skipping ${shift.file} (not found).`);
      continue;
    }

    const rawJson = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const parsed = z.array(questionSchema).parse(rawJson);
    console.log(`Validated ${parsed.length} questions in ${shift.file}`);

    if (dryRun) continue;

    for (const q of parsed) {
      const ch = resolveChapter(q.subject, q.chapterEn);
      const qExternalId = `${shift.slug}-q${String(q.qNum).padStart(3, "0")}`;
      const optionsJson = q.options.map((o) => ({
        id: o.id,
        textEn: o.textEn,
        textTe: o.textEn,
      }));

      const upserted = await prisma.question.upsert({
        where: { externalId: qExternalId },
        create: {
          externalId: qExternalId,
          version: 1,
          examTags: ["TG", "AP"],
          subject: q.subject,
          chapterId: ch.chapterId,
          chapterEn: ch.titleEn,
          chapterTe: ch.titleTe,
          difficulty: q.difficulty,
          stemEn: q.stemEn,
          stemTe: q.stemEn,
          optionsJson,
          sourceUrl: "https://eapcet.tsche.ac.in",
          sourceTitle: shift.titleEn,
          rightsBasis: "TG EAPCET 2025 Previous Year Question Paper",
          verifiedAt: new Date("2025-06-01T00:00:00Z"),
          status: "PUBLISHED",
          isSample: false,
        },
        update: {
          examTags: ["TG", "AP"],
          subject: q.subject,
          chapterId: ch.chapterId,
          chapterEn: ch.titleEn,
          chapterTe: ch.titleTe,
          difficulty: q.difficulty,
          stemEn: q.stemEn,
          stemTe: q.stemEn,
          optionsJson,
          sourceTitle: shift.titleEn,
          status: "PUBLISHED",
          isSample: false,
        },
      });

      await prisma.questionKey.upsert({
        where: { questionId: upserted.id },
        create: {
          questionId: upserted.id,
          correctOptionId: q.correctOptionId,
          explanationEn: q.explanationEn,
          explanationTe: q.explanationEn,
        },
        update: {
          correctOptionId: q.correctOptionId,
          explanationEn: q.explanationEn,
          explanationTe: q.explanationEn,
        },
      });

      totalImported += 1;
    }

    const mathsCount = parsed.filter((q) => q.subject === "MATHS").length;
    const physicsCount = parsed.filter((q) => q.subject === "PHYSICS").length;
    const chemCount = parsed.filter((q) => q.subject === "CHEMISTRY").length;
    const blueprint: Record<string, number> = {};
    if (mathsCount > 0) blueprint.MATHS = mathsCount;
    if (physicsCount > 0) blueprint.PHYSICS = physicsCount;
    if (chemCount > 0) blueprint.CHEMISTRY = chemCount;

    await prisma.testDefinition.upsert({
      where: { externalId: shift.externalId },
      create: {
        externalId: shift.externalId,
        titleEn: shift.titleEn,
        titleTe: shift.titleTe,
        mode: "FULL_MOCK",
        examTarget: "TG",
        year: 2025,
        difficulty: "Moderate",
        durationMinutes: parsed.length === 160 ? 180 : 90,
        totalQuestions: parsed.length,
        marksPerCorrect: 1,
        negativeMarks: 0,
        isExamPattern: parsed.length === 160,
        blueprintJson: blueprint,
        languageCoverage: ["en"],
        status: "PUBLISHED",
        isSample: false,
      },
      update: {
        titleEn: shift.titleEn,
        titleTe: shift.titleTe,
        durationMinutes: parsed.length === 160 ? 180 : 90,
        totalQuestions: parsed.length,
        isExamPattern: parsed.length === 160,
        blueprintJson: blueprint,
        status: "PUBLISHED",
        isSample: false,
      },
    });

    console.log(`Upserted Mock Test: ${shift.titleEn} (${parsed.length} Qs)`);
  }

  if (!dryRun) {
    const counts = await prisma.question.groupBy({
      by: ["subject", "chapterId"],
      where: { status: "PUBLISHED", isSample: false },
      _count: { _all: true },
    });
    const countMap = new Map(
      counts.map((c) => [`${c.subject}:${c.chapterId}`, c._count._all])
    );
    const allLessons = await prisma.testDefinition.findMany({
      where: { externalId: { startsWith: "lesson-" }, chapterId: { not: null } },
      select: { id: true, subject: true, chapterId: true },
    });
    let activeChapters = 0;
    for (const lesson of allLessons) {
      if (!lesson.subject || !lesson.chapterId) continue;
      const available = countMap.get(`${lesson.subject}:${lesson.chapterId}`) ?? 0;
      if (available > 0) {
        const targetCount = Math.min(20, available);
        await prisma.testDefinition.update({
          where: { id: lesson.id },
          data: {
            totalQuestions: targetCount,
            durationMinutes: Math.max(10, Math.round(targetCount * 1.5)),
            blueprintJson: { [lesson.subject]: targetCount },
          },
        });
        activeChapters += 1;
      }
    }
    console.log(`Synced chapter-wise test definitions: ${activeChapters} chapters now active.`);
  }

  console.log(`Done. Total questions imported/updated: ${totalImported}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
