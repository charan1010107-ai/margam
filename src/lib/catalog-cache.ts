import { unstable_cache } from "next/cache";
import type { Subject } from "@prisma/client";
import { getRuntimeDb } from "@/lib/db";

export const getCachedTestsCatalog = unstable_cache(
  async (allowSamples: boolean) => {
    const db = getRuntimeDb();
    const [defs, weightageRaw] = await Promise.all([
      db.testDefinition.findMany({
        where: {
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        select: {
          id: true,
          externalId: true,
          titleEn: true,
          titleTe: true,
          mode: true,
          examTarget: true,
          subject: true,
          chapterId: true,
          year: true,
          durationMinutes: true,
          totalQuestions: true,
          marksPerCorrect: true,
          negativeMarks: true,
          isExamPattern: true,
          blueprintJson: true,
          isSample: true,
        },
        orderBy: [{ mode: "asc" }, { createdAt: "asc" }],
      }),
      db.question.groupBy({
        by: ["subject", "chapterId", "chapterEn", "chapterTe", "sourceTitle"],
        where: {
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        _count: { _all: true },
      }),
    ]);

    return { defs, weightageRaw };
  },
  ["tests-catalog-v1"],
  { revalidate: 3600 }
);

export const getCachedPlaylists = unstable_cache(
  async (allowSamples: boolean) => {
    const db = getRuntimeDb();
    return db.playlist.findMany({
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: [{ subject: "asc" }, { createdAt: "asc" }],
    });
  },
  ["playlists-catalog-v1"],
  { revalidate: 3600 }
);

export const getCachedPublishedTestDef = unstable_cache(
  async (testId: string, allowSamples: boolean) => {
    const db = getRuntimeDb();
    return db.testDefinition.findFirst({
      where: {
        id: testId,
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      select: {
        id: true,
        mode: true,
        chapterId: true,
        durationMinutes: true,
        marksPerCorrect: true,
        negativeMarks: true,
        blueprintJson: true,
      },
    });
  },
  ["published-test-def-v1"],
  { revalidate: 3600 }
);

export const getCachedQuestionPool = unstable_cache(
  async (subject: Subject, chapterId: string | null, allowSamples: boolean) => {
    const db = getRuntimeDb();
    return db.question.findMany({
      where: {
        status: "PUBLISHED",
        subject,
        ...(chapterId ? { chapterId } : {}),
        ...(allowSamples ? {} : { isSample: false }),
      },
      select: {
        id: true,
        version: true,
        subject: true,
        chapterId: true,
        chapterEn: true,
        chapterTe: true,
      },
    });
  },
  ["question-pool-v1"],
  { revalidate: 3600 }
);
