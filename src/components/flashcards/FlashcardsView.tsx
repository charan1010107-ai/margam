"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PauseCircle, PlayCircle, RotateCcw, CheckCircle2 } from "lucide-react";
import { MathText } from "@/components/MathText";

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  explanation: string;
  state: number;
  due: string | null;
  isSuspended: boolean;
  isNew: boolean;
  isDue: boolean;
}

export interface FlashcardDeckItem {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  description: string;
  language: string;
  sourceTitle: string;
  verifiedAt: string;
  isSample: boolean;
  dueCount: number;
  newCount: number;
  cards: FlashcardItem[];
}

export interface ReviewHistoryItem {
  id: string;
  cardFront: string;
  rating: number;
  reviewedAt: string;
  dueAfter: string;
}

export interface SavedMistakeCard {
  questionId: string;
  subject: string;
  chapter: string;
  sourceTitle: string;
  stem: string;
  answer: string;
  explanation: string;
}

interface FlashcardsViewProps {
  decks: FlashcardDeckItem[];
  recentLogs: ReviewHistoryItem[];
  savedMistakes?: SavedMistakeCard[];
}

const RATING_LABELS: Array<{ rating: 1 | 2 | 3 | 4; label: string; keyHint: string }> = [
  { rating: 1, label: "Again", keyHint: "1" },
  { rating: 2, label: "Hard", keyHint: "2" },
  { rating: 3, label: "Good", keyHint: "3" },
  { rating: 4, label: "Easy", keyHint: "4" },
];

export function FlashcardsView({
  decks: initialDecks,
  recentLogs: initialLogs,
  savedMistakes: initialSavedMistakes = [],
}: FlashcardsViewProps) {
  const [decks, setDecks] = useState(initialDecks);
  const [savedMistakes, setSavedMistakes] = useState(initialSavedMistakes);
  const [flippedMistakeIds, setFlippedMistakeIds] = useState<Record<string, boolean>>({});
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [lastNextDue, setLastNextDue] = useState<string | null>(null);
  const [logs, setLogs] = useState(initialLogs);

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;
  const studyQueue = activeDeck
    ? activeDeck.cards.filter((c) => !c.isSuspended && (c.isNew || c.isDue))
    : [];
  const currentCard = studyQueue[0] ?? null;

  const handleRate = useCallback(
    async (rating: 1 | 2 | 3 | 4) => {
      if (!currentCard || !activeDeck || submitting) return;
      setSubmitting(true);
      const clientMutationId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `mut-${Date.now()}-${Math.random()}`;

      try {
        const res = await fetch("/api/flashcards/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cardId: currentCard.id,
            rating,
            clientMutationId,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            nextDue: string | null;
            state: number;
          };
          setLastNextDue(data.nextDue);
          setSessionReviewed((c) => c + 1);
          setRevealed(false);

          setDecks((prev) =>
            prev.map((d) => {
              if (d.id !== activeDeck.id) return d;
              const updatedCards = d.cards.map((c) =>
                c.id === currentCard.id
                  ? {
                      ...c,
                      state: data.state,
                      due: data.nextDue,
                      isNew: false,
                      isDue: false,
                    }
                  : c
              );
              return {
                ...d,
                cards: updatedCards,
                dueCount: updatedCards.filter((c) => !c.isSuspended && c.isDue)
                  .length,
                newCount: updatedCards.filter((c) => !c.isSuspended && c.isNew)
                  .length,
              };
            })
          );

          if (data.nextDue) {
            setLogs((prev) => [
              {
                id: clientMutationId,
                cardFront: currentCard.front,
                rating,
                reviewedAt: new Date().toISOString(),
                dueAfter: data.nextDue!,
              },
              ...prev.slice(0, 9),
            ]);
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
    [activeDeck, currentCard, submitting]
  );

  // Keyboard shortcuts: Space to reveal, 1-4 to rate
  useEffect(() => {
    if (!activeDeck || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!revealed && e.code === "Space") {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        if (e.key === "1") void handleRate(1);
        if (e.key === "2") void handleRate(2);
        if (e.key === "3") void handleRate(3);
        if (e.key === "4") void handleRate(4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeDeck, currentCard, handleRate, revealed]);

  const handleToggleSuspend = async (cardId: string, nextSuspended: boolean) => {
    const res = await fetch("/api/flashcards/suspend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId, isSuspended: nextSuspended }),
    });
    if (res.ok && activeDeck) {
      setRevealed(false);
      setDecks((prev) =>
        prev.map((d) =>
          d.id === activeDeck.id
            ? {
                ...d,
                cards: d.cards.map((c) =>
                  c.id === cardId ? { ...c, isSuspended: nextSuspended } : c
                ),
              }
            : d
        )
      );
    }
  };

  if (activeDeck) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveDeckId(null);
              setRevealed(false);
            }}
            className="min-h-[40px] text-sm font-semibold text-[var(--accent-forest)] hover:underline"
          >
            ← All Decks
          </button>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            Remaining in queue: {studyQueue.length} • Reviewed: {sessionReviewed}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            {activeDeck.subject} • {activeDeck.chapter}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[var(--ink-primary)]">
            {activeDeck.title}
          </h1>

          {currentCard ? (
            <div className="mt-6 space-y-6">
              <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-6">
                <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                  Prompt
                </p>
                <div className="mt-2 text-lg leading-relaxed text-[var(--ink-primary)]">
                  <MathText text={currentCard.front} />
                </div>

                {revealed && (
                  <div className="mt-5 border-t border-[var(--border-rule)] pt-5">
                    <p className="text-xs font-semibold uppercase text-[var(--accent-forest)]">
                      Answer
                    </p>
                    <div className="mt-2 text-lg font-semibold text-[var(--ink-primary)]">
                      <MathText text={currentCard.back} />
                    </div>
                    <div className="mt-2 text-sm text-[var(--ink-secondary)]">
                      <MathText text={currentCard.explanation} />
                    </div>
                  </div>
                )}
              </div>

              {!revealed ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-6 py-3 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
                  >
                    Reveal answer (Space)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSuspend(currentCard.id, true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <PauseCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Suspend card</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    Rate your recall (keys 1–4)
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {RATING_LABELS.map(({ rating, label, keyHint }) => (
                      <button
                        key={rating}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleRate(rating)}
                        className="min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                      >
                        {label}{" "}
                        <span className="ml-1 text-xs text-[var(--ink-muted)]">
                          ({keyHint})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-xl bg-[var(--bg-paper)] p-6 text-center">
              <CheckCircle2
                className="mx-auto h-8 w-8 text-[var(--accent-forest)]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-serif text-xl font-semibold">
                Deck caught up!
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Reviewed {sessionReviewed} card(s) this session.
                {lastNextDue && (
                  <> Next scheduled review: {lastNextDue.slice(0, 10)}.</>
                )}
              </p>
            </div>
          )}
        </div>

        {/* Suspended cards toggle */}
        {activeDeck.cards.some((c) => c.isSuspended) && (
          <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
              Suspended cards
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {activeDeck.cards
                .filter((c) => c.isSuspended)
                .map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="truncate text-[var(--ink-secondary)]">
                      {c.front}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleSuspend(c.id, false)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-forest)]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Resume</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
            <span>Spaced Repetition (FSRS)</span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            Flashcards
          </h1>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--accent-forest)] hover:underline"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Review mistakes on Dashboard</span>
        </Link>
      </header>

      {decks.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No published flashcard decks are available yet. Reviewed decks appear
          here once approved.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {decks.map((d) => (
            <div
              key={d.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                    {d.subject} • {d.chapter}
                  </span>
                  {d.isSample && (
                    <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                      SAMPLE
                    </span>
                  )}
                </div>
                <h2 className="mt-2 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                  {d.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {d.description}
                </p>
                <p className="mt-3 text-xs text-[var(--ink-muted)] tabular-nums">
                  Due: <strong className="text-[var(--ink-primary)]">{d.dueCount}</strong> •
                  New: <strong className="text-[var(--ink-primary)]">{d.newCount}</strong> •
                  Total: {d.cards.length}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
                <span className="text-xs text-[var(--ink-muted)]">
                  Checked {d.verifiedAt.slice(0, 10)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDeckId(d.id);
                    setSessionReviewed(0);
                    setLastNextDue(null);
                    setRevealed(false);
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-forest)] px-5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
                >
                  Study deck →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {savedMistakes.length > 0 && (
        <section aria-labelledby="saved-mistakes-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="saved-mistakes-heading"
                className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
              >
                Saved PYQ Mistakes &amp; Bookmarks ({savedMistakes.length})
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Questions saved from Daily Quiz &amp; Mock Tests — flip to revise or watch the chapter lesson.
              </p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {savedMistakes.map((m) => {
              const isFlipped = Boolean(flippedMistakeIds[m.questionId]);
              return (
                <article
                  key={m.questionId}
                  className="flex flex-col justify-between rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E740E]">
                        {m.subject} • {m.chapter}
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {m.sourceTitle}
                      </span>
                    </div>
                    <div className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">
                      <MathText text={m.stem} />
                    </div>
                    {isFlipped && (
                      <div className="mt-3 space-y-2 rounded-2xl border border-[#3B8B16]/25 bg-[#EDFBE2]/65 p-3.5 text-xs">
                        <p className="font-semibold text-[#2E740E]">
                          Answer: <MathText text={m.answer} />
                        </p>
                        <div className="text-[var(--ink-primary)]">
                          <MathText text={m.explanation} />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFlippedMistakeIds((prev) => ({
                            ...prev,
                            [m.questionId]: !isFlipped,
                          }))
                        }
                        className="rounded-full bg-[#111315] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        {isFlipped ? "Hide answer" : "Flip answer"}
                      </button>
                      <Link
                        href={`/playlists?subject=${encodeURIComponent(m.subject)}&chapter=${encodeURIComponent(m.chapter)}`}
                        className="rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3 py-1.5 text-xs font-semibold text-[#2E740E] hover:bg-[#EDFBE2]"
                      >
                        Watch video →
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/daily/bookmark", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ questionId: m.questionId }),
                        });
                        if (res.ok) {
                          setSavedMistakes((prev) =>
                            prev.filter((x) => x.questionId !== m.questionId)
                          );
                        }
                      }}
                      className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--error-rust)]"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {logs.length > 0 && (
        <section aria-labelledby="history-heading" className="space-y-3">
          <h2
            id="history-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Recent Review History
          </h2>
          <ul className="divide-y divide-[var(--border-rule)] rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-5">
            {logs.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <span className="font-medium text-[var(--ink-primary)]">
                  {l.cardFront}
                </span>
                <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                  Rating {l.rating} • Next due {l.dueAfter.slice(0, 10)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
