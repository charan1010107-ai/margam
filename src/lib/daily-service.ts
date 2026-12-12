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

  const results: DailyAssignmentView[] = [];

  for (const subject of subjects) {
    let assignment = await tx.dailyAssignment.findUnique({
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
        question: {
          include: {
            answerKey: true,
          },
        },
        submission: true,
      },
    });

    if (!assignment) {
      // Find previously assigned question IDs to prefer least recently used
      const past = await tx.dailyAssignment.findMany({
        where: { userId, subject },
        orderBy: { createdAt: "desc" },
        select: { questionId: true },
        take: 100,
      });
      const usedSet = new Set(past.map((p) => p.questionId));

      const candidates = await tx.question.findMany({
        where: {
          status: "PUBLISHED",
          subject,
          examTags: { has: examTarget },
          ...(allowSamples ? {} : { isSample: false }),
        },
        orderBy: { createdAt: "asc" },
        take: 50,
      });

      const chosen =
        candidates.find((c) => !usedSet.has(c.id)) ?? candidates[0] ?? null;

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

      try {
        assignment = await tx.dailyAssignment.create({
          data: {
            userId,
            examTarget,
            targetYear,
            subject,
            istDate,
            questionId: chosen.id,
            questionVersion: chosen.version,
          },
          include: {
            question: { include: { answerKey: true } },
            submission: true,
          },
        });
      } catch (err) {
        // Conflict-safe creation under concurrent requests
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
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
        } else {
          throw err;
        }
      }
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
