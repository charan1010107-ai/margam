import { cookies, headers } from "next/headers";
import { getRuntimeDb } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { normalizeLocale } from "@/lib/i18n";
import { getAuth } from "@/lib/auth";
import { LandingPage } from "@/components/LandingPage";
import type { PublicPreviewQuestion } from "@/components/HeroPreview";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("margam_locale")?.value);

  let isSignedIn = false;
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    isSignedIn = Boolean(session?.user?.id);
  } catch {
    isSignedIn = false;
  }

  let initialQuestions: PublicPreviewQuestion[] = [];
  let initialMode: "questions" | "planner" = "planner";

  try {
    const allowSamples = isSampleAllowed();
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

    if (rows.length > 0) {
      initialMode = "questions";
      initialQuestions = rows.map((row) => {
        const optionsRaw = Array.isArray(row.optionsJson)
          ? (row.optionsJson as Array<{
              id: string;
              textEn: string;
              textTe: string;
            }>)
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
    }
  } catch {
    // Graceful fallback to planner mode if DB is not yet migrated
    initialQuestions = [];
    initialMode = "planner";
  }

  return (
    <LandingPage
      initialLocale={locale}
      initialQuestions={initialQuestions}
      initialMode={initialMode}
      isSignedIn={isSignedIn}
    />
  );
}
