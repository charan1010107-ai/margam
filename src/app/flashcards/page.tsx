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
  type SavedMistakeCard,
} from "@/components/flashcards/FlashcardsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Flashcards" };

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams?: Promise<{ subject?: string; chapter?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fflashcards");
  }

  const allowSamples = isSampleAllowed();
  const now = new Date();

  const data = await withStudentContext(session.userId, async (tx) => {
    const [profile, rawDecks, rawLogs, rawBookmarks] = await Promise.all([
      tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { preferredLocale: true },
      }),
      tx.flashcardDeck.findMany({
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
      }),
      tx.flashcardReviewLog.findMany({
        where: { userId: session.userId },
        include: {
          card: { select: { frontEn: true, frontTe: true } },
        },
        orderBy: { reviewedAt: "desc" },
        take: 10,
      }),
      tx.questionBookmark.findMany({
        where: { userId: session.userId },
        include: {
          question: {
            include: { answerKey: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);
    const locale = profile?.preferredLocale ?? "en";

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

    const recentLogs: ReviewHistoryItem[] = rawLogs.map((l) => ({
      id: l.id,
      cardFront: locale === "te" ? l.card.frontTe : l.card.frontEn,
      rating: l.rating,
      reviewedAt: l.reviewedAt.toISOString(),
      dueAfter: l.dueAfter.toISOString(),
    }));

    const savedMistakes: SavedMistakeCard[] = rawBookmarks
      .filter((b) => b.question && b.question.answerKey)
      .map((b) => {
        const q = b.question;
        const opts = Array.isArray(q.optionsJson)
          ? (q.optionsJson as Array<{ id: string; textEn: string; textTe: string }>)
          : [];
        const correctIdx = opts.findIndex(
          (o) => o.id === q.answerKey!.correctOptionId
        );
        const correctOpt = correctIdx >= 0 ? opts[correctIdx] : null;
        const answerLabel = correctOpt
          ? `${String.fromCharCode(65 + correctIdx)}. ${
              locale === "te" ? correctOpt.textTe : correctOpt.textEn
            }`
          : q.answerKey!.correctOptionId.toUpperCase();
        return {
          questionId: q.id,
          subject: q.subject,
          chapter: locale === "te" ? q.chapterTe : q.chapterEn,
          sourceTitle: q.sourceTitle,
          stem: locale === "te" ? q.stemTe : q.stemEn,
          answer: answerLabel,
          explanation:
            locale === "te"
              ? q.answerKey!.explanationTe
              : q.answerKey!.explanationEn,
        };
      });

    return { locale, decks, recentLogs, savedMistakes };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <FlashcardsView
        decks={data.decks}
        recentLogs={data.recentLogs}
        savedMistakes={data.savedMistakes}
        initialSubject={sp.subject}
        initialChapter={sp.chapter}
      />
    </AppShell>
  );
}
