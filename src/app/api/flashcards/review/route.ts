import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getVerifiedSession } from "@/lib/security";
import { submitFlashcardReviewAtomic } from "@/lib/fsrs-service";

const reviewSchema = z.object({
  cardId: z.string().min(1),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  clientMutationId: z.string().min(8).max(120),
});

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

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review payload." },
      { status: 400 }
    );
  }

  const allowSamples = isSampleAllowed();
  const now = new Date();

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

      const card = await tx.flashcard.findFirst({
        where: {
          id: parsed.data.cardId,
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
      });
      if (!card) {
        return { error: "Flashcard not found.", status: 404 as const };
      }

      const outcome = await submitFlashcardReviewAtomic(tx, {
        userId: session.userId,
        cardId: card.id,
        rating: parsed.data.rating,
        clientMutationId: parsed.data.clientMutationId,
        now,
      });

      return { status: 200 as const, ...outcome };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      deduplicated: result.deduplicated,
      nextDue: result.schedule?.due.toISOString() ?? null,
      state: result.schedule?.state ?? 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to record review." },
      { status: 500 }
    );
  }
}
