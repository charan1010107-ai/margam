import { redirect } from "next/navigation";
import type { Subject } from "@prisma/client";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { getSyllabusUnitMeta } from "@/lib/eapcet-syllabus";
import { AppShell } from "@/components/AppShell";
import {
  TestsCatalogView,
  type ChapterWeightageItem,
} from "@/components/tests/TestsCatalogView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tests" };

export default async function TestsPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Ftests");
  }

  const allowSamples = isSampleAllowed();

  const data = await withStudentContext(session.userId, async (tx) => {
    const [profile, defs, allAttempts, weightageRaw] = await Promise.all([
      tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { preferredLocale: true },
      }),
      tx.testDefinition.findMany({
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
      tx.testAttempt.findMany({
        where: { userId: session.userId },
        select: {
          id: true,
          testId: true,
          status: true,
          score: true,
          maxScore: true,
          startedAt: true,
          test: { select: { titleEn: true, titleTe: true } },
        },
        orderBy: { startedAt: "desc" },
      }),
      tx.question.groupBy({
        by: ["subject", "chapterId", "chapterEn", "chapterTe", "sourceTitle"],
        where: {
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        _count: { _all: true },
      }),
    ]);

    const locale = profile?.preferredLocale ?? "en";

    const countMap = new Map<Subject, number>();
    const chapterCountMap = new Map<string, number>();
    for (const b of weightageRaw) {
      countMap.set(b.subject, (countMap.get(b.subject) ?? 0) + b._count._all);
      const key = `${b.subject}:${b.chapterId}`;
      chapterCountMap.set(key, (chapterCountMap.get(key) ?? 0) + b._count._all);
    }

    const completionMap = new Map<
      string,
      { count: number; bestScore: number | null; bestMaxScore: number | null }
    >();
    for (const row of allAttempts) {
      if (row.status !== "SUBMITTED") continue;
      const prev = completionMap.get(row.testId);
      const nextCount = (prev?.count ?? 0) + 1;
      const takeNewScore =
        row.score !== null &&
        (prev?.bestScore === null ||
          prev?.bestScore === undefined ||
          row.score > prev.bestScore);
      completionMap.set(row.testId, {
        count: nextCount,
        bestScore: takeNewScore ? row.score : (prev?.bestScore ?? null),
        bestMaxScore: takeNewScore
          ? row.maxScore
          : (prev?.bestMaxScore ?? row.maxScore ?? null),
      });
    }

    const tests = defs
      .map((t) => {
        const bp = t.blueprintJson as Record<string, number>;
        const missing: string[] = [];
        let allZero = true;
        for (const [subj, needed] of Object.entries(bp)) {
          const have = t.chapterId
            ? (chapterCountMap.get(`${subj}:${t.chapterId}`) ?? 0)
            : (countMap.get(subj as Subject) ?? 0);
          if (have > 0) allZero = false;
          if (have < needed) {
            missing.push(`${subj}: need ${needed}, have ${have}`);
          }
        }
        const questionsPending = missing.length > 0 && allZero;
        const unitMeta = getSyllabusUnitMeta(t.externalId, t.subject);
        const completion = completionMap.get(t.id);
        return {
          id: t.id,
          externalId: t.externalId,
          title: locale === "te" ? t.titleTe : t.titleEn,
          mode: t.mode,
          examTarget: t.examTarget,
          subject: t.subject,
          year: t.year,
          durationMinutes: t.durationMinutes,
          totalQuestions: t.totalQuestions,
          marksPerCorrect: t.marksPerCorrect,
          negativeMarks: t.negativeMarks,
          isExamPattern: t.isExamPattern && missing.length === 0,
          isSample: t.isSample,
          available: missing.length === 0,
          questionsPending,
          availabilityNote:
            missing.length === 0
              ? null
              : questionsPending
                ? "Questions coming soon — lesson added to syllabus."
                : `Insufficient verified questions (${missing.join("; ")}). Never shortened.`,
          unitKey: unitMeta.unitKey,
          unitLabel:
            locale === "te" ? unitMeta.unitLabelTe : unitMeta.unitLabelEn,
          unitOrder: unitMeta.unitOrder,
          lessonOrder: unitMeta.lessonOrder,
          completedCount: completion?.count ?? 0,
          bestScore: completion?.bestScore ?? null,
          bestMaxScore: completion?.bestMaxScore ?? null,
        };
      })
      .sort((a, b) => {
        if (a.unitOrder !== b.unitOrder) return a.unitOrder - b.unitOrder;
        if (a.lessonOrder !== b.lessonOrder) return a.lessonOrder - b.lessonOrder;
        return a.title.localeCompare(b.title);
      });

    const attempts = allAttempts.slice(0, 20).map((a) => ({
      id: a.id,
      testId: a.testId,
      testTitle: locale === "te" ? a.test.titleTe : a.test.titleEn,
      status: a.status,
      score: a.score,
      maxScore: a.maxScore,
      startedAt: a.startedAt.toISOString(),
    }));

    const weightageMap = new Map<string, ChapterWeightageItem>();
    const yearSet = new Set<string>();
    for (const row of weightageRaw) {
      const yearMatch = /\b(20\d{2})\b/.exec(row.sourceTitle);
      const yr = yearMatch?.[1] ?? "2026";
      yearSet.add(yr);
      const key = `${row.subject}:${row.chapterId}`;
      const existing = weightageMap.get(key) ?? {
        chapterId: row.chapterId,
        chapter: locale === "te" ? row.chapterTe : row.chapterEn,
        subject: row.subject,
        total: 0,
        byYear: {},
      };
      existing.total += row._count._all;
      existing.byYear[yr] = (existing.byYear[yr] ?? 0) + row._count._all;
      weightageMap.set(key, existing);
    }
    const weightageYears = Array.from(yearSet).sort();
    const weightageRows = Array.from(weightageMap.values()).sort(
      (a, b) => b.total - a.total
    );

    return { locale, tests, attempts, weightageRows, weightageYears };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <TestsCatalogView
        tests={data.tests}
        attempts={data.attempts}
        weightageRows={data.weightageRows}
        weightageYears={data.weightageYears}
      />
    </AppShell>
  );
}
