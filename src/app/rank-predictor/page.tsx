import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import { RankPredictorView } from "@/components/rank/RankPredictorView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rank Predictor" };

export default async function RankPredictorPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Frank-predictor");
  }

  const data = await withStudentContext(session.userId, async (tx) => {
    const [profile, latestAttempt] = await Promise.all([
      tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { preferredLocale: true },
      }),
      tx.testAttempt.findFirst({
        where: {
          userId: session.userId,
          status: { in: ["SUBMITTED", "EXPIRED"] },
          maxScore: 160,
        },
        include: {
          test: { select: { titleEn: true, titleTe: true } },
          responses: {
            select: { questionId: true, selectedOptionId: true },
          },
        },
        orderBy: { submittedAt: "desc" },
      }),
    ]);

    const locale = profile?.preferredLocale ?? "en";

    let latestMock: {
      testTitle: string;
      maths: number;
      physics: number;
      chemistry: number;
      total: number;
    } | null = null;

    if (latestAttempt) {
      const qIds = latestAttempt.responses.map((r) => r.questionId);
      const questions = await tx.question.findMany({
        where: { id: { in: qIds } },
        select: { id: true, subject: true, answerKey: { select: { correctOptionId: true } } },
      });
      const qMap = new Map(questions.map((q) => [q.id, q]));
      let maths = 0;
      let physics = 0;
      let chemistry = 0;
      for (const r of latestAttempt.responses) {
        const q = qMap.get(r.questionId);
        if (q?.answerKey && r.selectedOptionId === q.answerKey.correctOptionId) {
          if (q.subject === "MATHS") maths += 1;
          else if (q.subject === "PHYSICS") physics += 1;
          else if (q.subject === "CHEMISTRY") chemistry += 1;
        }
      }
      latestMock = {
        testTitle:
          locale === "te"
            ? latestAttempt.test.titleTe
            : latestAttempt.test.titleEn,
        maths,
        physics,
        chemistry,
        total: maths + physics + chemistry,
      };
    }

    return { locale, latestMock };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <RankPredictorView latestMock={data.latestMock} />
    </AppShell>
  );
}
