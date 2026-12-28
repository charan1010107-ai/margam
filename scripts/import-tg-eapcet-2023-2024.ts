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
  dir: string;
  file: string;
  externalId: string;
  titleEn: string;
  titleTe: string;
  slug: string;
  year: number;
  verifiedAt: string;
}

const SHIFTS: ShiftConfig[] = [
  // 2023 shifts
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-12-s1.json",
    externalId: "ts-eamcet-2023-shift-12-may-s1",
    titleEn: "TS EAMCET 12 May 2023 Shift 1",
    titleTe: "TS EAMCET 12 మే 2023 షిఫ్ట్ 1",
    slug: "ts-2023-0512-s1",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-12-s2.json",
    externalId: "ts-eamcet-2023-shift-12-may-s2",
    titleEn: "TS EAMCET 12 May 2023 Shift 2",
    titleTe: "TS EAMCET 12 మే 2023 షిఫ్ట్ 2",
    slug: "ts-2023-0512-s2",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-13-s1.json",
    externalId: "ts-eamcet-2023-shift-13-may-s1",
    titleEn: "TS EAMCET 13 May 2023 Shift 1",
    titleTe: "TS EAMCET 13 మే 2023 షిఫ్ట్ 1",
    slug: "ts-2023-0513-s1",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-13-s2.json",
    externalId: "ts-eamcet-2023-shift-13-may-s2",
    titleEn: "TS EAMCET 13 May 2023 Shift 2",
    titleTe: "TS EAMCET 13 మే 2023 షిఫ్ట్ 2",
    slug: "ts-2023-0513-s2",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-14-s1.json",
    externalId: "ts-eamcet-2023-shift-14-may-s1",
    titleEn: "TS EAMCET 14 May 2023 Shift 1",
    titleTe: "TS EAMCET 14 మే 2023 షిఫ్ట్ 1",
    slug: "ts-2023-0514-s1",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2023",
    file: "2023-05-14-s2.json",
    externalId: "ts-eamcet-2023-shift-14-may-s2",
    titleEn: "TS EAMCET 14 May 2023 Shift 2",
    titleTe: "TS EAMCET 14 మే 2023 షిఫ్ట్ 2",
    slug: "ts-2023-0514-s2",
    year: 2023,
    verifiedAt: "2023-06-01T00:00:00Z",
  },
  // 2024 shifts
  {
    dir: "tg-eapcet-2024",
    file: "2024-05-09-s1.json",
    externalId: "tg-eapcet-2024-shift-9-may-s1",
    titleEn: "TG EAPCET 9 May 2024 Shift 1",
    titleTe: "TG EAPCET 9 మే 2024 షిఫ్ట్ 1",
    slug: "tg-2024-0509-s1",
    year: 2024,
    verifiedAt: "2024-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2024",
    file: "2024-05-09-s2.json",
    externalId: "tg-eapcet-2024-shift-9-may-s2",
    titleEn: "TG EAPCET 9 May 2024 Shift 2",
    titleTe: "TG EAPCET 9 మే 2024 షిఫ్ట్ 2",
    slug: "tg-2024-0509-s2",
    year: 2024,
    verifiedAt: "2024-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2024",
    file: "2024-05-10-s1.json",
    externalId: "tg-eapcet-2024-shift-10-may-s1",
    titleEn: "TG EAPCET 10 May 2024 Shift 1",
    titleTe: "TG EAPCET 10 మే 2024 షిఫ్ట్ 1",
    slug: "tg-2024-0510-s1",
    year: 2024,
    verifiedAt: "2024-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2024",
    file: "2024-05-10-s2.json",
    externalId: "tg-eapcet-2024-shift-10-may-s2",
    titleEn: "TG EAPCET 10 May 2024 Shift 2",
    titleTe: "TG EAPCET 10 మే 2024 షిఫ్ట్ 2",
    slug: "tg-2024-0510-s2",
    year: 2024,
    verifiedAt: "2024-06-01T00:00:00Z",
  },
  {
    dir: "tg-eapcet-2024",
    file: "2024-05-11-s1.json",
    externalId: "tg-eapcet-2024-shift-11-may-s1",
    titleEn: "TG EAPCET 11 May 2024 Shift 1",
    titleTe: "TG EAPCET 11 మే 2024 షిఫ్ట్ 1",
    slug: "tg-2024-0511-s1",
    year: 2024,
    verifiedAt: "2024-06-01T00:00:00Z",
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
  const dataRoot = path.resolve(process.cwd(), "prisma/data");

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
    const filePath = path.join(dataRoot, shift.dir, shift.file);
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
          rightsBasis: `${shift.year} TSCHE Previous Year Question Paper`,
          verifiedAt: new Date(shift.verifiedAt),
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

    await prisma.testDefinition.upsert({
      where: { externalId: shift.externalId },
      create: {
        externalId: shift.externalId,
        titleEn: shift.titleEn,
        titleTe: shift.titleTe,
        mode: "FULL_MOCK",
        examTarget: "TG",
        year: shift.year,
        difficulty: "Moderate",
        durationMinutes: 180,
        totalQuestions: parsed.length,
        marksPerCorrect: 1,
        negativeMarks: 0,
        isExamPattern: true,
        blueprintJson: {
          MATHS: mathsCount,
          PHYSICS: physicsCount,
          CHEMISTRY: chemCount,
        },
        languageCoverage: ["en"],
        status: "PUBLISHED",
        isSample: false,
      },
      update: {
        titleEn: shift.titleEn,
        titleTe: shift.titleTe,
        totalQuestions: parsed.length,
        blueprintJson: {
          MATHS: mathsCount,
          PHYSICS: physicsCount,
          CHEMISTRY: chemCount,
        },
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
