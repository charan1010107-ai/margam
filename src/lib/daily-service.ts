import { Prisma, type ExamTarget, type Subject } from "@prisma/client";
import type { Locale } from "@/lib/i18n";

export interface DailyAssignmentView {
  assignmentId: string | null;
  subject: Subject;
  available: boolean;
  question: {
    id: string;
    chapter: string;
    difficulty: string;
    stem: string;
    options: Array<{ id: string; text: string }>;
    diagramRef: string | null;
    altText: string | null;
    sourceTitle: string;
    sourceUrl: string;
    verifiedAt: string;
    isSample: boolean;
    bookmarked: boolean;
  } | null;
  submission: {
    selectedOptionId: string;
    isCorrect: boolean;
    correctOptionId: string;
    explanation: string;
    submittedAt: string;
  } | null;
}

export function getTargetDifficulty(
  correctCount: number,
  totalCount: number
): "Easy" | "Moderate" | "Hard" {
  if (totalCount === 0) return "Easy";
  const accuracy = correctCount / totalCount;
  if (accuracy < 0.5) return "Easy";
  if (accuracy <= 0.8) return "Moderate";
  return "Hard";
}

export function pickAdaptiveQuestion<
  T extends { id: string; difficulty: string },
>(
  candidates: T[],
  usedIds: Set<string>,
  correctCount: number,
  totalCount: number
): T | null {
  if (candidates.length === 0) return null;
  const target = getTargetDifficulty(correctCount, totalCount).toLowerCase();
  const unused = candidates.filter((c) => !usedIds.has(c.id));
  const pool = unused.length > 0 ? unused : candidates;
  return (
    pool.find((c) => c.difficulty.toLowerCase() === target) ??
    pool[0] ??
    candidates[0] ??
    null
  );
}

export async function getOrCreateDailyAssignments(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    examTarget: ExamTarget;
    targetYear: number;
    subjects: Subject[];
    istDate: string;
    locale: Locale;
    allowSamples: boolean;
  }
): Promise<DailyAssignmentView[]> {
  const { userId, examTarget, targetYear, subjects, istDate, locale, allowSamples } =
    params;

  const existingRows = await tx.dailyAssignment.findMany({
    where: {
      userId,
      examTarget,
      targetYear,
      istDate,
      subject: { in: subjects },
    },
    include: {
      question: {
        include: {
          answerKey: true,
        },
      },
      submission: true,
    },
  });
  const existingBySubject = new Map(existingRows.map((r) => [r.subject, r]));

  const results: DailyAssignmentView[] = [];

  for (const subject of subjects) {
    let assignment = existingBySubject.get(subject) ?? null;

    if (!assignment) {
      const [past, recentSubs, candidates] = await Promise.all([
        tx.dailyAssignment.findMany({
          where: { userId, subject },
          orderBy: { createdAt: "desc" },
          select: { questionId: true },
          take: 100,
        }),
        tx.dailySubmission.findMany({
          where: { userId, assignment: { subject } },
          orderBy: { submittedAt: "desc" },
          select: { isCorrect: true },
          take: 20,
        }),
        tx.question.findMany({
          where: {
            status: "PUBLISHED",
            subject,
            examTags: { has: examTarget },
            ...(allowSamples ? {} : { isSample: false }),
          },
          orderBy: { createdAt: "asc" },
          take: 100,
        }),
      ]);
      const usedSet = new Set(past.map((p) => p.questionId));
      const correctCount = recentSubs.filter((s) => s.isCorrect).length;

      const chosen = pickAdaptiveQuestion(
        candidates,
        usedSet,
        correctCount,
        recentSubs.length
      );

      if (!chosen) {
        results.push({
          assignmentId: null,
          subject,
          available: false,
          question: null,
          submission: null,
        });
        continue;
      }

      await tx.dailyAssignment.createMany({
        data: [
          {
            userId,
            examTarget,
            targetYear,
            subject,
            istDate,
            questionId: chosen.id,
            questionVersion: chosen.version,
          },
        ],
        skipDuplicates: true,
      });

      assignment = await tx.dailyAssignment.findUnique({
        where: {
          userId_examTarget_targetYear_subject_istDate: {
            userId,
            examTarget,
            targetYear,
            subject,
            istDate,
          },
        },
        include: {
          question: { include: { answerKey: true } },
          submission: true,
        },
      });
    }

    if (!assignment) {
      results.push({
        assignmentId: null,
        subject,
        available: false,
        question: null,
        submission: null,
      });
      continue;
    }

    const q = assignment.question;
    const bookmark = await tx.questionBookmark.findUnique({
      where: {
        userId_questionId: {
          userId,
          questionId: q.id,
        },
      },
    });

    const optionsRaw = Array.isArray(q.optionsJson)
      ? (q.optionsJson as Array<{ id: string; textEn: string; textTe: string }>)
      : [];

    // NEVER expose answerKey before submission!
    const submission =
      assignment.submission && q.answerKey
        ? {
            selectedOptionId: assignment.submission.selectedOptionId,
            isCorrect: assignment.submission.isCorrect,
            correctOptionId: q.answerKey.correctOptionId,
            explanation:
              locale === "te"
                ? q.answerKey.explanationTe
                : q.answerKey.explanationEn,
            submittedAt: assignment.submission.submittedAt.toISOString(),
          }
        : null;

    results.push({
      assignmentId: assignment.id,
      subject,
      available: true,
      question: {
        id: q.id,
        chapter: locale === "te" ? q.chapterTe : q.chapterEn,
        difficulty: q.difficulty,
        stem: locale === "te" ? q.stemTe : q.stemEn,
        options: optionsRaw.map((opt) => ({
          id: opt.id,
          text: locale === "te" ? opt.textTe : opt.textEn,
        })),
        diagramRef: q.diagramRef,
        altText: q.altText,
        sourceTitle: q.sourceTitle,
        sourceUrl: q.sourceUrl,
        verifiedAt: q.verifiedAt.toISOString(),
        isSample: q.isSample,
        bookmarked: Boolean(bookmark),
      },
      submission,
    });
  }

  return results;
}
