import fs from "node:fs";
import path from "node:path";
import { PrismaClient, type Subject } from "@prisma/client";
import { z } from "zod";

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

const questionSchema = z.object({
  qNum: z.number().int().min(1).max(160),
  subject: z.enum(["MATHS", "PHYSICS", "CHEMISTRY"]),
  chapterEn: z.string().min(1),
  difficulty: z.enum(["Easy", "Moderate", "Hard"]),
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

interface ShiftMeta {
  file: string;
  externalId: string;
  titleEn: string;
  titleTe: string;
  slug: string;
}

const SHIFTS: ShiftMeta[] = [
  {
    file: "9-may-shift-1.json",
    externalId: "tg-eapcet-2026-shift-9-may-s1",
    titleEn: "TG EAPCET 9 May 2026 Shift 1",
    titleTe: "TG EAPCET 9 మే 2026 షిఫ్ట్ 1",
    slug: "tg-2026-0509-s1",
  },
  {
    file: "9-may-shift-2.json",
    externalId: "tg-eapcet-2026-shift-9-may-s2",
    titleEn: "TG EAPCET 9 May 2026 Shift 2",
    titleTe: "TG EAPCET 9 మే 2026 షిఫ్ట్ 2",
    slug: "tg-2026-0509-s2",
  },
  {
    file: "10-may-shift-1.json",
    externalId: "tg-eapcet-2026-shift-10-may-s1",
    titleEn: "TG EAPCET 10 May 2026 Shift 1",
    titleTe: "TG EAPCET 10 మే 2026 షిఫ్ట్ 1",
    slug: "tg-2026-0510-s1",
  },
  {
    file: "10-may-shift-2.json",
    externalId: "tg-eapcet-2026-shift-10-may-s2",
    titleEn: "TG EAPCET 10 May 2026 Shift 2",
    titleTe: "TG EAPCET 10 మే 2026 షిఫ్ట్ 2",
    slug: "tg-2026-0510-s2",
  },
  {
    file: "11-may-shift-1.json",
    externalId: "tg-eapcet-2026-shift-11-may-s1",
    titleEn: "TG EAPCET 11 May 2026 Shift 1",
    titleTe: "TG EAPCET 11 మే 2026 షిఫ్ట్ 1",
    slug: "tg-2026-0511-s1",
  },
  {
    file: "11-may-shift-2.json",
    externalId: "tg-eapcet-2026-shift-11-may-s2",
    titleEn: "TG EAPCET 11 May 2026 Shift 2",
    titleTe: "TG EAPCET 11 మే 2026 షిఫ్ట్ 2",
    slug: "tg-2026-0511-s2",
  },
];

const CHAPTER_ALIASES: Record<string, string> = {
  "random variables and probability distributions": "math-random-variables",
  "random variables probability distributions": "math-random-variables",
  "binomial distribution": "math-random-variables",
  "sequences and series": "math-mathematical-induction",
  "progressions": "math-mathematical-induction",
  "trigonometric ratios identities": "math-trigonometric-ratios",
  "trigonometric ratios and identities": "math-trigonometric-ratios",
  "trigonometry": "math-trigonometric-ratios",
  "areas": "math-definite-integrals",
  "area under curves": "math-definite-integrals",
  "areas under curves": "math-definite-integrals",
  "mean value theorems": "math-differentiation",
  "differentiability": "math-differentiation",
  "tangents normals": "math-differentiation",
  "tangents and normals": "math-differentiation",
  "errors approximations": "math-differentiation",
  "errors and approximations": "math-differentiation",
  "maxima minima monotonicity": "math-differentiation",
  "maxima minima": "math-differentiation",
  "rate of change of quantities": "math-differentiation",
  "applications of derivatives": "math-differentiation",
  "continuity and differentiability": "math-limits-continuity",
  "3d geometry vectors": "math-addition-of-vectors",
  "vector algebra": "math-addition-of-vectors",
  "direction cosines and direction ratios": "math-3d-coordinates",
  "three dimensional geometry": "math-3d-coordinates",
  "3d geometry": "math-3d-coordinates",
  "quadratic equations": "math-quadratic-expressions",
  "statistics": "math-measures-of-dispersion",
  "determinants": "math-matrices",
  "electric charges fields": "phys-electric-charges",
  "system of particles and rotational motion": "phys-rotational-motion",
  "system of particles rotational motion": "phys-rotational-motion",
  "dual nature of radiation matter": "phys-dual-nature",
  "electrostatic potential capacitance": "phys-electrostatic-potential",
  "work energy power collisions": "phys-work-energy-power",
  "moving charges magnetism": "phys-moving-charges",
  "organic chemistry some basic principles and techniques": "chem-organic-basics",
  "organic chemistry basic principles techniques": "chem-organic-basics",
  "organic chemistry some basic principles": "chem-organic-basics",
  "organic chemistry quantitative analysis": "chem-organic-basics",
  "general principles and processes of isolation of elements": "chem-metallurgy",
  "general principles processes of isolation of elements": "chem-metallurgy",
  "aldehydes ketones carboxylic acids": "chem-alcohols-carbonyls",
  "aldehydes ketones and carboxylic acids": "chem-alcohols-carbonyls",
  "alcohols phenols and ethers": "chem-alcohols-carbonyls",
  "ionic equilibrium": "chem-equilibrium-acids-bases",
  "some basic concepts of chemistry": "chem-stoichiometry",
  "redox reactions": "chem-stoichiometry",
  "amines": "chem-nitrogen-compounds",
  "structure of atom": "chem-atomic-structure",
};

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
  const dataDir = path.resolve(process.cwd(), "prisma/data/tg-eapcet-2026");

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
    const aliasedId = CHAPTER_ALIASES[norm];
    if (aliasedId) {
      const aliased = list.find((c) => c.chapterId === aliasedId);
      if (aliased) return aliased;
    }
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
      console.log(`Skipping ${shift.file} (not found yet).`);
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
          rightsBasis: "TG EAPCET 2026 Previous Year Question Paper",
          verifiedAt: new Date("2026-06-01T00:00:00Z"),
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
        year: 2026,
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
