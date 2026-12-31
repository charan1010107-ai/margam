import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";
import { computeStreak, getIstDateString } from "@/lib/ist";

const submitSchema = z.object({
  assignmentId: z.string().min(1),
  selectedOptionId: z.string().min(1),
  locale: z.enum(["en", "te"]).default("en"),
  retryUnscored: z.boolean().optional().default(false),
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

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  const { assignmentId, selectedOptionId, locale, retryUnscored } = parsed.data;

  try {
    const result = await withStudentContext(session.userId, async (tx) => {
      const [profile, assignment] = await Promise.all([
        tx.studentProfile.findUnique({
          where: { userId: session.userId },
          select: { consentStatus: true, createdAt: true },
        }),
        tx.dailyAssignment.findUnique({
          where: { id: assignmentId },
          include: {
            question: { include: { answerKey: true } },
            submission: true,
          },
        }),
      ]);

      if (
        !profile ||
        profile.consentStatus === "PENDING_AGE_GATE" ||
        profile.consentStatus === "PENDING_GUARDIAN" ||
        profile.consentStatus === "REVOKED"
      ) {
        return { error: "Active consent required.", status: 403 as const };
      }

      if (!assignment || assignment.userId !== session.userId) {
        return { error: "Assignment not found.", status: 404 as const };
      }

      const key = assignment.question.answerKey;
      if (!key) {
        return { error: "Answer key unavailable.", status: 500 as const };
      }

      const optionsRaw = Array.isArray(assignment.question.optionsJson)
        ? (assignment.question.optionsJson as Array<{ id: string }>)
        : [];
      if (!optionsRaw.some((o) => o.id === selectedOptionId)) {
        return { error: "Invalid option.", status: 400 as const };
      }

      const isCorrect = key.correctOptionId === selectedOptionId;
      const explanation =
        locale === "te" ? key.explanationTe : key.explanationEn;

      // Lock first scored answer; allow separate unscored retries
      if (assignment.submission) {
        if (!retryUnscored) {
          return {
            status: 200 as const,
            alreadyLocked: true,
            isCorrect: assignment.submission.isCorrect,
            selectedOptionId: assignment.submission.selectedOptionId,
            correctOptionId: key.correctOptionId,
            explanation,
          };
        }
        return {
          status: 200 as const,
          alreadyLocked: true,
          retryUnscored: true,
          isCorrect,
          selectedOptionId,
          correctOptionId: key.correctOptionId,
          explanation,
        };
      }

      await Promise.all([
        tx.dailySubmission.create({
          data: {
            assignmentId: assignment.id,
            userId: session.userId,
            selectedOptionId,
            isCorrect,
          },
        }),
        tx.studentDayActivity.upsert({
          where: {
            userId_istDate: {
              userId: session.userId,
              istDate: assignment.istDate,
            },
          },
          update: {},
          create: {
            userId: session.userId,
            istDate: assignment.istDate,
            sourceKind: "DAILY",
          },
        }),
      ]);

      const activities = await tx.studentDayActivity.findMany({
        where: { userId: session.userId },
        select: { istDate: true },
      });

      const streak = computeStreak(
        activities.map((a) => a.istDate),
        getIstDateString(),
        getIstDateString(profile.createdAt)
      );

      return {
        status: 200 as const,
        alreadyLocked: false,
        isCorrect,
        selectedOptionId,
        correctOptionId: key.correctOptionId,
        explanation,
        streak,
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to submit daily answer." },
      { status: 500 }
    );
  }
}
