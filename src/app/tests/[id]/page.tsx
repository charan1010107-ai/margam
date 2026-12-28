import { notFound, redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import { TestBriefingView } from "@/components/tests/TestBriefingView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Test Briefing" };

export default async function TestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Ftests");
  }

  const { id } = await params;
  const allowSamples = isSampleAllowed();

  const data = await withStudentContext(session.userId, async (tx) => {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { preferredLocale: true },
    });
    const locale = profile?.preferredLocale ?? "en";

    const testDef = await tx.testDefinition.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
    });
    if (!testDef) return null;

    let displayTitle = locale === "te" ? testDef.titleTe : testDef.titleEn;
    if (testDef.mode === "FULL_MOCK") {
      const mockIds = await tx.testDefinition.findMany({
        where: {
          mode: "FULL_MOCK",
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        select: { id: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      const mockIdx = mockIds.findIndex((m) => m.id === testDef.id);
      if (mockIdx >= 0) {
        displayTitle =
          locale === "te" ? `మాక్ టెస్ట్ ${mockIdx + 1}` : `Mock Test ${mockIdx + 1}`;
      }
    }

    return {
      locale,
      test: {
        id: testDef.id,
        title: displayTitle,
        mode: testDef.mode,
        examTarget: testDef.examTarget,
        year: testDef.year,
        durationMinutes: testDef.durationMinutes,
        totalQuestions: testDef.totalQuestions,
        marksPerCorrect: testDef.marksPerCorrect,
        negativeMarks: testDef.negativeMarks,
        languageCoverage: testDef.languageCoverage,
        isSample: testDef.isSample,
      },
    };
  });

  if (!data) {
    notFound();
  }

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <TestBriefingView test={data.test} />
    </AppShell>
  );
}
