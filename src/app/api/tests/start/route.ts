import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma, Subject } from "@prisma/client";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getVerifiedSession } from "@/lib/security";
import type { BlueprintSnapshot, QuestionOrderItem } from "@/lib/test-scoring";

const startSchema = z.object({
  testId: z.string().min(1),
});

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = startSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid testId." }, { status: 400 });
  }

  const allowSamples = isSampleAllowed();

  try {
    const result = await withStudentContext(session.userId, async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
      });
      if (
        !profile ||
        profile.consentStatus === "PENDING_AGE_GATE" ||
        profile.consentStatus === "PENDING_GUARDIAN" ||
        profile.consentStatus === "REVOKED"
      ) {
        return { error: "Active consent required.", status: 403 as const };
      }

      const testDef = await tx.testDefinition.findFirst({
        where: {
          id: parsed.data.testId,
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
      });

      if (!testDef) {
        return { error: "Test not found.", status: 404 as const };
      }

      const countsBySubject = testDef.blueprintJson as Record<string, number>;
      const questionOrder: QuestionOrderItem[] = [];

      for (const [subjKey, needed] of Object.entries(countsBySubject)) {
        const subject = subjKey as Subject;
        const pool = await tx.question.findMany({
          where: {
            status: "PUBLISHED",
            subject,
            ...(testDef.chapterId ? { chapterId: testDef.chapterId } : {}),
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

        if (pool.length < needed) {
          return {
            error: `Insufficient verified questions for ${subject}: need ${needed}, found ${pool.length}. Full papers are never shortened.`,
            status: 409 as const,
          };
        }

        // Double-pass Fisher-Yates shuffle across the full multi-year bank
        const picked = shuffleArray(shuffleArray(pool)).slice(0, needed);
        for (const q of picked) {
          questionOrder.push({
            questionId: q.id,
            version: q.version,
            subject: q.subject,
            chapterId: q.chapterId,
            chapterEn: q.chapterEn,
            chapterTe: q.chapterTe,
          });
        }
      }

      const finalOrder =
        testDef.mode === "FULL_MOCK"
          ? questionOrder
          : shuffleArray(questionOrder);

      const startedAt = new Date();
      const deadlineAt = new Date(
        startedAt.getTime() + testDef.durationMinutes * 60_000
      );

      const blueprintSnapshot: BlueprintSnapshot = {
        marksPerCorrect: testDef.marksPerCorrect,
        negativeMarks: testDef.negativeMarks,
        durationMinutes: testDef.durationMinutes,
        countsBySubject,
      };

      const attempt = await tx.testAttempt.create({
        data: {
          userId: session.userId,
          testId: testDef.id,
          status: "IN_PROGRESS",
          revision: 1,
          startedAt,
          deadlineAt,
          blueprintSnapshot:
            blueprintSnapshot as unknown as Prisma.InputJsonValue,
          questionOrderJson: finalOrder as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.attemptResponse.createMany({
        data: finalOrder.map((q) => ({
          attemptId: attempt.id,
          userId: session.userId,
          questionId: q.questionId,
          selectedOptionId: null,
          markedForReview: false,
          visited: false,
        })),
      });

      return { attemptId: attempt.id, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { attemptId: result.attemptId },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to start test attempt." },
      { status: 500 }
    );
  }
}
