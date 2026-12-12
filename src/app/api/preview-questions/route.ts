import { NextResponse } from "next/server";
import { getRuntimeDb } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") === "te" ? "te" : "en";
  const allowSamples = isSampleAllowed();

  try {
    const db = getRuntimeDb();
    const rows = await db.previewQuestion.findMany({
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: [{ subject: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        externalId: true,
        subject: true,
        chapterEn: true,
        chapterTe: true,
        difficulty: true,
        stemEn: true,
        stemTe: true,
        optionsJson: true,
        sourceTitle: true,
        sourceUrl: true,
        verifiedAt: true,
        isSample: true,
      },
    });

    if (rows.length === 0) {
      return NextResponse.json({
        mode: "planner",
        questions: [],
      });
    }

    const questions = rows.map((row) => {
      const optionsRaw = Array.isArray(row.optionsJson)
        ? (row.optionsJson as Array<{ id: string; textEn: string; textTe: string }>)
        : [];
      return {
        id: row.id,
        externalId: row.externalId,
        subject: row.subject,
        chapter: locale === "te" ? row.chapterTe : row.chapterEn,
        difficulty: row.difficulty,
        stem: locale === "te" ? row.stemTe : row.stemEn,
        options: optionsRaw.map((opt) => ({
          id: opt.id,
          text: locale === "te" ? opt.textTe : opt.textEn,
        })),
        sourceTitle: row.sourceTitle,
        sourceUrl: row.sourceUrl,
        verifiedAt: row.verifiedAt.toISOString(),
        isSample: row.isSample,
      };
    });

    return NextResponse.json({
      mode: "questions",
      questions,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load preview questions right now." },
      { status: 500 }
    );
  }
}
