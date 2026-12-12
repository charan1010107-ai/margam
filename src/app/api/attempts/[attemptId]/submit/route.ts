import { NextResponse } from "next/server";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";
import { finalizeAttemptAtomic } from "@/lib/test-scoring";

export async function POST(
  _request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { attemptId } = await context.params;
  const now = new Date();

  try {
    const finalized = await withStudentContext(session.userId, async (tx) => {
      const existing = await tx.testAttempt.findUnique({
        where: { id: attemptId },
        select: { id: true, userId: true, deadlineAt: true },
      });
      if (!existing || existing.userId !== session.userId) {
        return null;
      }

      const targetStatus =
        now.getTime() > existing.deadlineAt.getTime() ? "EXPIRED" : "SUBMITTED";

      return finalizeAttemptAtomic(tx, {
        attemptId: existing.id,
        userId: session.userId,
        now,
        targetStatus,
      });
    });

    if (!finalized) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    return NextResponse.json({
      attemptId: finalized.id,
      status: finalized.status,
      score: finalized.score,
      maxScore: finalized.maxScore,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to finalize attempt." },
      { status: 500 }
    );
  }
}
