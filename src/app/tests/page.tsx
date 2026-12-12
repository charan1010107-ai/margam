import { redirect } from "next/navigation";
import type { Subject } from "@prisma/client";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import { TestsCatalogView } from "@/components/tests/TestsCatalogView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tests" };

export default async function TestsPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Ftests");
  }

  const allowSamples = isSampleAllowed();

  const data = await withStudentContext(session.userId, async (tx) => {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { preferredLocale: true },
    });
    const locale = profile?.preferredLocale ?? "en";

    const defs = await tx.testDefinition.findMany({
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: [{ mode: "asc" }, { createdAt: "asc" }],
    });

    // Check bank counts per subject
    const bankCounts = await tx.question.groupBy({
      by: ["subject"],
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      _count: { _all: true },
    });
    const countMap = new Map<Subject, number>(
      bankCounts.map((b) => [b.subject, b._count._all])
    );

    const tests = defs.map((t) => {
      const bp = t.blueprintJson as Record<string, number>;
      const missing: string[] = [];
      let allZero = true;
      for (const [subj, needed] of Object.entries(bp)) {
        const have = countMap.get(subj as Subject) ?? 0;
        if (have > 0) allZero = false;
        if (have < needed) {
          missing.push(`${subj}: need ${needed}, have ${have}`);
        }
      }
      const questionsPending = missing.length > 0 && allZero;
      return {
        id: t.id,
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
      };
    });

    const attemptsRaw = await tx.testAttempt.findMany({
      where: { userId: session.userId },
      include: {
        test: { select: { titleEn: true, titleTe: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 20,
    });

    const attempts = attemptsRaw.map((a) => ({
      id: a.id,
      testId: a.testId,
      testTitle: locale === "te" ? a.test.titleTe : a.test.titleEn,
      status: a.status,
      score: a.score,
      maxScore: a.maxScore,
      startedAt: a.startedAt.toISOString(),
    }));

    return { locale, tests, attempts };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <TestsCatalogView tests={data.tests} attempts={data.attempts} />
    </AppShell>
  );
}
