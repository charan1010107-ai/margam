import { notFound, redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";
import {
  finalizeAttemptAtomic,
  type QuestionOrderItem,
} from "@/lib/test-scoring";
import {
  TestRunnerView,
  type RunnerQuestionItem,
} from "@/components/tests/TestRunnerView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Active Test" };

export default async function AttemptRunnerPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Ftests");
  }

  const { attemptId } = await params;
  const now = new Date();

  const data = await withStudentContext(session.userId, async (tx) => {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { preferredLocale: true },
    });
    const locale = profile?.preferredLocale ?? "en";

    const attempt = await tx.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        test: { select: { id: true, mode: true, titleEn: true, titleTe: true } },
        responses: true,
      },
    });

    if (!attempt || attempt.userId !== session.userId) {
      return { notFound: true as const };
    }

    if (attempt.status !== "IN_PROGRESS") {
      return { redirectResult: true as const };
    }

    // Lazy finalization if deadline elapsed while tab was closed
    if (now.getTime() >= attempt.deadlineAt.getTime()) {
      await finalizeAttemptAtomic(tx, {
        attemptId: attempt.id,
        userId: session.userId,
        now,
        targetStatus: "EXPIRED",
      });
      return { redirectResult: true as const };
    }

    const order = attempt.questionOrderJson as unknown as QuestionOrderItem[];
    const qIds = order.map((o) => o.questionId);

    // Explicitly select ONLY stem & options—never answerKey!
    const questionsRaw = await tx.question.findMany({
      where: { id: { in: qIds } },
      select: {
        id: true,
        subject: true,
        chapterEn: true,
        chapterTe: true,
        difficulty: true,
        stemEn: true,
        stemTe: true,
        sourceTitle: true,
        optionsJson: true,
      },
    });

    const qMap = new Map(questionsRaw.map((q) => [q.id, q]));
    const respMap = new Map(attempt.responses.map((r) => [r.questionId, r]));

    const runnerQuestions: RunnerQuestionItem[] = order
      .map((item): RunnerQuestionItem | null => {
        const q = qMap.get(item.questionId);
        if (!q) return null;
        const resp = respMap.get(item.questionId);
        const optionsRaw = Array.isArray(q.optionsJson)
          ? (q.optionsJson as Array<{
              id: string;
              textEn: string;
              textTe: string;
            }>)
          : [];
        return {
          questionId: q.id,
          subject: q.subject,
          chapter: locale === "te" ? q.chapterTe : q.chapterEn,
          difficulty: q.difficulty,
          sourceTitle: attempt.test.mode === "FULL_MOCK" ? undefined : q.sourceTitle,
          stem: locale === "te" ? q.stemTe : q.stemEn,
          options: optionsRaw.map((o) => ({
            id: o.id,
            text: locale === "te" ? o.textTe : o.textEn,
          })),
          selectedOptionId: resp?.selectedOptionId ?? null,
          markedForReview: resp?.markedForReview ?? false,
          visited: resp?.visited ?? false,
          timeSpentSeconds: resp?.timeSpentSeconds ?? 0,
        };
      })
      .filter((x): x is RunnerQuestionItem => x !== null);

    const remainingSeconds = Math.max(
      0,
      Math.floor((attempt.deadlineAt.getTime() - now.getTime()) / 1000)
    );

    let testTitle = locale === "te" ? attempt.test.titleTe : attempt.test.titleEn;
    if (attempt.test.mode === "FULL_MOCK") {
      const mockIds = await tx.testDefinition.findMany({
        where: { mode: "FULL_MOCK", status: "PUBLISHED" },
        select: { id: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      const mockIdx = mockIds.findIndex((m) => m.id === attempt.test.id);
      if (mockIdx >= 0) {
        testTitle =
          locale === "te" ? `మాక్ టెస్ట్ ${mockIdx + 1}` : `Mock Test ${mockIdx + 1}`;
      }
    }

    return {
      notFound: false as const,
      redirectResult: false as const,
      testTitle,
      revision: attempt.revision,
      remainingSeconds,
      runnerQuestions,
    };
  });

  if ("notFound" in data && data.notFound) {
    notFound();
  }
  if ("redirectResult" in data && data.redirectResult) {
    redirect(`/attempts/${attemptId}/result`);
  }

  return (
    <TestRunnerView
      attemptId={attemptId}
      testTitle={data.testTitle}
      initialRevision={data.revision}
      initialRemainingSeconds={data.remainingSeconds}
      questions={data.runnerQuestions}
    />
  );
}
