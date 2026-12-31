import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma, Subject } from "@prisma/client";
import {
  getCachedPublishedTestDef,
  getCachedQuestionPool,
} from "@/lib/catalog-cache";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import {
  checkDistributedRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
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

  const rl = await checkDistributedRateLimit(`tests-start:${session.userId}`, 12, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl);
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
    const testDef = await getCachedPublishedTestDef(parsed.data.testId, allowSamples);
    if (!testDef) {
      return NextResponse.json({ error: "Test not found." }, { status: 404 });
    }

    const countsBySubject = testDef.blueprintJson as Record<string, number>;
    const subjectEntries = Object.entries(countsBySubject);
    const pools = await Promise.all(
      subjectEntries.map(([subjKey]) =>
        getCachedQuestionPool(
          subjKey as Subject,
          testDef.chapterId ?? null,
          allowSamples
        )
      )
    );

    const questionOrder: QuestionOrderItem[] = [];
    for (let idx = 0; idx < subjectEntries.length; idx++) {
      const [subjKey, needed] = subjectEntries[idx]!;
      const pool = pools[idx] ?? [];
      if (pool.length < needed) {
        return NextResponse.json(
          {
            error: `Insufficient verified questions for ${subjKey}: need ${needed}, found ${pool.length}. Full papers are never shortened.`,
          },
          { status: 409 }
        );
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

    const result = await withStudentContext(session.userId, async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { consentStatus: true },
      });
      if (
        !profile ||
        profile.consentStatus === "PENDING_AGE_GATE" ||
        profile.consentStatus === "PENDING_GUARDIAN" ||
        profile.consentStatus === "REVOKED"
      ) {
        return { error: "Active consent required.", status: 403 as const };
      }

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
