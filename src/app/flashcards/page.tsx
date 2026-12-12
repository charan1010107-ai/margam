import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import {
  FlashcardsView,
  type FlashcardDeckItem,
  type ReviewHistoryItem,
} from "@/components/flashcards/FlashcardsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Flashcards" };

export default async function FlashcardsPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fflashcards");
  }

  const allowSamples = isSampleAllowed();
  const now = new Date();

  const data = await withStudentContext(session.userId, async (tx) => {
    const profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { preferredLocale: true },
    });
    const locale = profile?.preferredLocale ?? "en";

    const rawDecks = await tx.flashcardDeck.findMany({
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      include: {
        cards: {
          where: {
            status: "PUBLISHED",
            ...(allowSamples ? {} : { isSample: false }),
          },
          include: {
            schedules: {
              where: { userId: session.userId },
            },
          },
        },
      },
      orderBy: [{ subject: "asc" }, { createdAt: "asc" }],
    });

    const decks: FlashcardDeckItem[] = rawDecks.map((d) => {
      const cards = d.cards.map((c) => {
        const sched = c.schedules[0] ?? null;
        const isSuspended = sched?.isSuspended ?? false;
        const isNew = !sched || sched.reps === 0;
        const isDue = Boolean(
          sched && sched.reps > 0 && sched.due.getTime() <= now.getTime()
        );
        return {
          id: c.id,
          front: locale === "te" ? c.frontTe : c.frontEn,
          back: locale === "te" ? c.backTe : c.backEn,
          explanation: locale === "te" ? c.explanationTe : c.explanationEn,
          state: sched?.state ?? 0,
          due: sched ? sched.due.toISOString() : null,
          isSuspended,
          isNew,
          isDue,
        };
      });

      return {
        id: d.id,
        subject: d.subject,
        chapter: locale === "te" ? d.chapterTe : d.chapterEn,
        title: locale === "te" ? d.titleTe : d.titleEn,
        description: locale === "te" ? d.descriptionTe : d.descriptionEn,
        language: d.language,
        sourceTitle: d.sourceTitle,
        verifiedAt: d.verifiedAt.toISOString(),
        isSample: d.isSample,
        dueCount: cards.filter((c) => !c.isSuspended && c.isDue).length,
        newCount: cards.filter((c) => !c.isSuspended && c.isNew).length,
        cards,
      };
    });

    const rawLogs = await tx.flashcardReviewLog.findMany({
      where: { userId: session.userId },
      include: {
        card: { select: { frontEn: true, frontTe: true } },
      },
      orderBy: { reviewedAt: "desc" },
      take: 10,
    });

    const recentLogs: ReviewHistoryItem[] = rawLogs.map((l) => ({
      id: l.id,
      cardFront: locale === "te" ? l.card.frontTe : l.card.frontEn,
      rating: l.rating,
      reviewedAt: l.reviewedAt.toISOString(),
      dueAfter: l.dueAfter.toISOString(),
    }));

    return { locale, decks, recentLogs };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <FlashcardsView decks={data.decks} recentLogs={data.recentLogs} />
    </AppShell>
  );
}
