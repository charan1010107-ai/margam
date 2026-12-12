import { Prisma, type AttemptStatus, type Subject } from "@prisma/client";
import { getIstDateString } from "@/lib/ist";

export interface BlueprintSnapshot {
  marksPerCorrect: number;
  negativeMarks: number;
  durationMinutes: number;
  countsBySubject: Record<string, number>;
}

export interface QuestionOrderItem {
  questionId: string;
  version: number;
  subject: Subject;
  chapterId: string;
  chapterEn: string;
  chapterTe: string;
}

export interface TopicBreakdownRow {
  subject: Subject;
  chapterId: string;
  chapterEn: string;
  chapterTe: string;
  correct: number;
  incorrect: number;
  skipped: number;
  total: number;
}

export interface ScoringResult {
  score: number;
  maxScore: number;
  attemptedCount: number;
  skippedCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercent: number | null;
  topicBreakdown: TopicBreakdownRow[];
}

export function scoreAttempt(params: {
  blueprint: BlueprintSnapshot;
  questionOrder: QuestionOrderItem[];
  responsesByQuestionId: Map<string, string | null>;
  correctOptionByQuestionId: Map<string, string>;
}): ScoringResult {
  const {
    blueprint,
    questionOrder,
    responsesByQuestionId,
    correctOptionByQuestionId,
  } = params;

  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;

  const topicMap = new Map<string, TopicBreakdownRow>();

  for (const item of questionOrder) {
    const selected = responsesByQuestionId.get(item.questionId) ?? null;
    const correctId = correctOptionByQuestionId.get(item.questionId);
    const topicKey = `${item.subject}::${item.chapterId}`;

    const topic = topicMap.get(topicKey) ?? {
      subject: item.subject,
      chapterId: item.chapterId,
      chapterEn: item.chapterEn,
      chapterTe: item.chapterTe,
      correct: 0,
      incorrect: 0,
      skipped: 0,
      total: 0,
    };
    topic.total += 1;

    if (!selected) {
      skippedCount += 1;
      topic.skipped += 1;
    } else if (correctId && selected === correctId) {
      correctCount += 1;
      topic.correct += 1;
    } else {
      incorrectCount += 1;
      topic.incorrect += 1;
    }

    topicMap.set(topicKey, topic);
  }

  const attemptedCount = correctCount + incorrectCount;
  const maxScore = questionOrder.length * blueprint.marksPerCorrect;
  const score =
    correctCount * blueprint.marksPerCorrect -
    incorrectCount * blueprint.negativeMarks;

  const accuracyPercent =
    attemptedCount > 0
      ? Math.round((correctCount / attemptedCount) * 1000) / 10
      : null;

  return {
    score,
    maxScore,
    attemptedCount,
    skippedCount,
    correctCount,
    incorrectCount,
    accuracyPercent,
    topicBreakdown: Array.from(topicMap.values()),
  };
}

export async function finalizeAttemptAtomic(
  tx: Prisma.TransactionClient,
  params: {
    attemptId: string;
    userId: string;
    now: Date;
    targetStatus: Extract<AttemptStatus, "SUBMITTED" | "EXPIRED">;
  }
) {
  const { attemptId, userId, now, targetStatus } = params;

  const attempt = await tx.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      responses: true,
    },
  });

  if (!attempt || attempt.userId !== userId) {
    return null;
  }

  // Idempotent: already finalized
  if (attempt.status !== "IN_PROGRESS") {
    return attempt;
  }

  const blueprint = attempt.blueprintSnapshot as unknown as BlueprintSnapshot;
  const questionOrder =
    attempt.questionOrderJson as unknown as QuestionOrderItem[];

  const questionIds = questionOrder.map((q) => q.questionId);
  const keys = await tx.questionKey.findMany({
    where: { questionId: { in: questionIds } },
    select: { questionId: true, correctOptionId: true },
  });

  const correctOptionByQuestionId = new Map(
    keys.map((k) => [k.questionId, k.correctOptionId])
  );
  const responsesByQuestionId = new Map(
    attempt.responses.map((r) => [r.questionId, r.selectedOptionId])
  );

  const scored = scoreAttempt({
    blueprint,
    questionOrder,
    responsesByQuestionId,
    correctOptionByQuestionId,
  });

  const finalized = await tx.testAttempt.update({
    where: { id: attempt.id },
    data: {
      status: targetStatus,
      submittedAt: now,
      score: scored.score,
      maxScore: scored.maxScore,
      attemptedCount: scored.attemptedCount,
      skippedCount: scored.skippedCount,
      correctCount: scored.correctCount,
      incorrectCount: scored.incorrectCount,
      topicBreakdownJson:
        scored.topicBreakdown as unknown as Prisma.InputJsonValue,
    },
  });

  // Count completed nonempty test toward student's IST streak
  if (scored.attemptedCount > 0) {
    const istDate = getIstDateString(now);
    await tx.studentDayActivity.upsert({
      where: {
        userId_istDate: {
          userId,
          istDate,
        },
      },
      update: {},
      create: {
        userId,
        istDate,
        sourceKind: "TEST",
      },
    });
  }

  return finalized;
}
