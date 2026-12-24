import { notFound, redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import type {
  QuestionOrderItem,
  TopicBreakdownRow,
} from "@/lib/test-scoring";
import { AppShell } from "@/components/AppShell";
import {
  AttemptResultView,
  type ResultQuestionReview,
} from "@/components/tests/AttemptResultView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Test Result" };

export default async function AttemptResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Ftests");
  }

  const { attemptId } = await params;

  const data = await withStudentContext(session.userId, async (tx) => {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { preferredLocale: true },
    });
    const locale = profile?.preferredLocale ?? "en";

    const attempt = await tx.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        test: { select: { id: true, titleEn: true, titleTe: true } },
        responses: true,
      },
    });

    if (!attempt || attempt.userId !== session.userId) {
      return { notFound: true as const };
    }
    if (attempt.status === "IN_PROGRESS") {
      return { redirectRunner: true as const };
    }

    const order = attempt.questionOrderJson as unknown as QuestionOrderItem[];
    const qIds = order.map((o) => o.questionId);

    const questions = await tx.question.findMany({
      where: { id: { in: qIds } },
      include: { answerKey: true },
    });
    const bookmarks = await tx.questionBookmark.findMany({
      where: { userId: session.userId, questionId: { in: qIds } },
      select: { questionId: true },
    });

    const qMap = new Map(questions.map((q) => [q.id, q]));
    const respMap = new Map(attempt.responses.map((r) => [r.questionId, r]));
    const bmSet = new Set(bookmarks.map((b) => b.questionId));

    const reviews: ResultQuestionReview[] = order
      .map((item): ResultQuestionReview | null => {
        const q = qMap.get(item.questionId);
        if (!q || !q.answerKey) return null;
        const resp = respMap.get(item.questionId);
        const selected = resp?.selectedOptionId ?? null;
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
          sourceTitle: q.sourceTitle,
          stem: locale === "te" ? q.stemTe : q.stemEn,
          options: optionsRaw.map((o) => ({
            id: o.id,
            text: locale === "te" ? o.textTe : o.textEn,
          })),
          selectedOptionId: selected,
          correctOptionId: q.answerKey.correctOptionId,
          isCorrect: selected === q.answerKey.correctOptionId,
          explanation:
            locale === "te"
              ? q.answerKey.explanationTe
              : q.answerKey.explanationEn,
          bookmarked: bmSet.has(q.id),
          timeSpentSeconds: resp?.timeSpentSeconds ?? 0,
        };
      })
      .filter((x): x is ResultQuestionReview => x !== null);

    const endMs = (attempt.submittedAt ?? attempt.deadlineAt).getTime();
    const elapsedMinutes = Math.max(
      1,
      Math.round((endMs - attempt.startedAt.getTime()) / 60_000)
    );

    return {
      notFound: false as const,
      redirectRunner: false as const,
      locale,
      testId: attempt.test.id,
      testTitle: locale === "te" ? attempt.test.titleTe : attempt.test.titleEn,
      status: attempt.status as "SUBMITTED" | "EXPIRED",
      score: attempt.score ?? 0,
      maxScore: attempt.maxScore ?? 0,
      attemptedCount: attempt.attemptedCount ?? 0,
      skippedCount: attempt.skippedCount ?? 0,
      correctCount: attempt.correctCount ?? 0,
      incorrectCount: attempt.incorrectCount ?? 0,
      elapsedMinutes,
      topicBreakdown:
        (attempt.topicBreakdownJson as unknown as TopicBreakdownRow[]) ?? [],
      reviews,
    };
  });

  if ("notFound" in data && data.notFound) {
    notFound();
  }
  if ("redirectRunner" in data && data.redirectRunner) {
    redirect(`/attempts/${attemptId}`);
  }

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <AttemptResultView
        testId={data.testId}
        testTitle={data.testTitle}
        status={data.status}
        score={data.score}
        maxScore={data.maxScore}
        attemptedCount={data.attemptedCount}
        skippedCount={data.skippedCount}
        correctCount={data.correctCount}
        incorrectCount={data.incorrectCount}
        elapsedMinutes={data.elapsedMinutes}
        topicBreakdown={data.topicBreakdown}
        reviews={data.reviews}
      />
    </AppShell>
  );
}
