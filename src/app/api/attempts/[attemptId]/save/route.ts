import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";
import { finalizeAttemptAtomic } from "@/lib/test-scoring";

const saveSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().nullable(),
  markedForReview: z.boolean(),
  visited: z.boolean().default(true),
  timeSpentSeconds: z.number().int().min(0).max(10800).optional(),
  expectedRevision: z.number().int().min(1),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { attemptId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid save payload." }, { status: 400 });
  }

  const now = new Date();

  try {
    const result = await withStudentContext(session.userId, async (tx) => {
      const attempt = await tx.testAttempt.findUnique({
        where: { id: attemptId },
      });

      if (!attempt || attempt.userId !== session.userId) {
        return { error: "Attempt not found.", status: 404 as const };
      }

      if (attempt.status !== "IN_PROGRESS") {
        return {
          error: "Attempt is already finalized.",
          status: 409 as const,
          finalized: true,
        };
      }

      // Server-side deadline enforcement: never accept answers arriving after expiry
      if (now.getTime() > attempt.deadlineAt.getTime()) {
        await finalizeAttemptAtomic(tx, {
          attemptId: attempt.id,
          userId: session.userId,
          now,
          targetStatus: "EXPIRED",
        });
        return {
          error: "Time expired. Attempt has been finalized.",
          status: 409 as const,
          expired: true,
        };
      }

      // Optimistic revision check for duplicate tabs / stale writes
      if (attempt.revision !== parsed.data.expectedRevision) {
        return {
          error: "Stale revision detected from another tab.",
          status: 409 as const,
          currentRevision: attempt.revision,
        };
      }

      await tx.attemptResponse.upsert({
        where: {
          attemptId_questionId: {
            attemptId: attempt.id,
            questionId: parsed.data.questionId,
          },
        },
        update: {
          selectedOptionId: parsed.data.selectedOptionId,
          markedForReview: parsed.data.markedForReview,
          visited: parsed.data.visited,
          ...(parsed.data.timeSpentSeconds !== undefined
            ? { timeSpentSeconds: parsed.data.timeSpentSeconds }
            : {}),
        },
        create: {
          attemptId: attempt.id,
          userId: session.userId,
          questionId: parsed.data.questionId,
          selectedOptionId: parsed.data.selectedOptionId,
          markedForReview: parsed.data.markedForReview,
          visited: parsed.data.visited,
          timeSpentSeconds: parsed.data.timeSpentSeconds ?? 0,
        },
      });

      const updated = await tx.testAttempt.update({
        where: { id: attempt.id },
        data: { revision: { increment: 1 } },
        select: { revision: true },
      });

      return { status: 200 as const, revision: updated.revision };
    });

    if ("error" in result) {
      return NextResponse.json(result, { status: result.status });
    }

    return NextResponse.json({ revision: result.revision });
  } catch {
    return NextResponse.json(
      { error: "Unable to save response." },
      { status: 500 }
    );
  }
}
