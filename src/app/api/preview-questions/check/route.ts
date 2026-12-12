import { NextResponse } from "next/server";
import { z } from "zod";
import { getRuntimeDb } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";

const checkSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().min(1),
  locale: z.enum(["en", "te"]).default("en"),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = checkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission payload." },
      { status: 400 }
    );
  }

  const { questionId, selectedOptionId, locale } = parsed.data;
  const allowSamples = isSampleAllowed();

  try {
    const db = getRuntimeDb();
    const question = await db.previewQuestion.findFirst({
      where: {
        id: questionId,
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      include: {
        answerKey: true,
      },
    });

    if (!question || !question.answerKey) {
      return NextResponse.json(
        { error: "Preview question not found." },
        { status: 404 }
      );
    }

    const optionsRaw = Array.isArray(question.optionsJson)
      ? (question.optionsJson as Array<{ id: string }>)
      : [];
    const validOption = optionsRaw.some((opt) => opt.id === selectedOptionId);
    if (!validOption) {
      return NextResponse.json(
        { error: "Selected option is not valid for this question." },
        { status: 400 }
      );
    }

    const isCorrect =
      question.answerKey.correctOptionId === selectedOptionId;

    return NextResponse.json({
      questionId: question.id,
      isCorrect,
      correctOptionId: question.answerKey.correctOptionId,
      explanation:
        locale === "te"
          ? question.answerKey.explanationTe
          : question.answerKey.explanationEn,
      sourceTitle: question.sourceTitle,
      sourceUrl: question.sourceUrl,
      verifiedAt: question.verifiedAt.toISOString(),
      isSample: question.isSample,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not verify answer right now." },
      { status: 500 }
    );
  }
}
