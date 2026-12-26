"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PauseCircle,
  PlayCircle,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Search,
  Layers,
  ArrowLeft,
  FlipHorizontal2,
} from "lucide-react";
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
  initialSubject?: string;
  initialChapter?: string;
}

const RATING_LABELS: Array<{
  rating: 1 | 2 | 3 | 4;
  label: string;
  sublabel: string;
  keyHint: string;
  styleClass: string;
}> = [
  {
    rating: 1,
    label: "Again",
    sublabel: "Reset",
    keyHint: "1",
    styleClass:
      "border-[#b9382c]/30 bg-[#fef2f2] text-[#991b1b] hover:border-[#b9382c] hover:bg-[#fee2e2]",
  },
  {
    rating: 2,
    label: "Hard",
    sublabel: "Soon",
    keyHint: "2",
    styleClass:
      "border-[#d97706]/30 bg-[#fffbeb] text-[#92400e] hover:border-[#d97706] hover:bg-[#fef3c7]",
  },
  {
    rating: 3,
    label: "Good",
    sublabel: "On track",
    keyHint: "3",
    styleClass:
      "border-[#2e7d14]/35 bg-[#edfbe2] text-[#1f5c0b] hover:border-[#2e7d14] hover:bg-[#dcf7c8]",
  },
  {
    rating: 4,
    label: "Easy",
    sublabel: "Mastered",
    keyHint: "4",
    styleClass:
      "border-[#8ce043] bg-[#8ce043]/25 text-[#111315] hover:bg-[#8ce043]/45",
  },
];

function getSubjectTheme(subject: string): {
  image: string;
  label: string;
  pillClass: string;
  ringColor: string;
} {
  const s = subject.toUpperCase();
  if (s === "PHYSICS") {
    return {
      image: "/images/flashcards-physics.svg",
      label: "Physics",
      pillClass: "bg-[#e0f2fe] text-[#075985] border-[#bae6fd]",
      ringColor: "#0284c7",
    };
  }
  if (s === "CHEMISTRY") {
    return {
      image: "/images/flashcards-chemistry.jpg",
      label: "Chemistry",
      pillClass: "bg-[#fef3c7] text-[#92400e] border-[#fde68a]",
      ringColor: "#d97706",
    };
  }
  return {
    image: "/images/flashcards-maths.jpg",
    label: "Mathematics",
    pillClass: "bg-[#edfbe2] text-[#2e7d14] border-[#bbf7d0]",
    ringColor: "#2e7d14",
  };
}

export function FlashcardsView({
  decks: initialDecks,
  recentLogs: initialLogs,
  savedMistakes: initialSavedMistakes = [],
  initialSubject,
  initialChapter,
}: FlashcardsViewProps) {
  const [decks, setDecks] = useState(initialDecks);
  const [savedMistakes, setSavedMistakes] = useState(initialSavedMistakes);
  const [flippedMistakeIds, setFlippedMistakeIds] = useState<
    Record<string, boolean>
  >({});
  const [activeDeckId, setActiveDeckId] = useState<string | null>(() => {
    if (!initialChapter) return null;
    const chNorm = initialChapter.trim().toLowerCase();
    const subjNorm = initialSubject?.trim().toUpperCase();
    const candidates = subjNorm
      ? initialDecks.filter((d) => d.subject.toUpperCase() === subjNorm)
      : initialDecks;
    const exact = candidates.find((d) => d.chapter.toLowerCase() === chNorm);
    if (exact) return exact.id;
    const partial = candidates.find(
      (d) =>
        d.chapter.toLowerCase().includes(chNorm) ||
        chNorm.includes(d.chapter.toLowerCase())
    );
    return partial?.id ?? null;
  });
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [lastNextDue, setLastNextDue] = useState<string | null>(null);
  const [logs, setLogs] = useState(initialLogs);
  const [subjectFilter, setSubjectFilter] = useState<string>(() => {
    const s = initialSubject?.trim().toUpperCase();
    return s === "MATHS" || s === "PHYSICS" || s === "CHEMISTRY" ? s : "ALL";
  });
  const [searchQuery, setSearchQuery] = useState<string>(initialChapter ?? "");

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;
  const studyQueue = activeDeck
    ? activeDeck.cards.filter((c) => !c.isSuspended && (c.isNew || c.isDue))
    : [];
  const currentCard = studyQueue[0] ?? null;

  const filteredDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return decks.filter((d) => {
      if (subjectFilter !== "ALL" && d.subject.toUpperCase() !== subjectFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.chapter.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q)
      );
    });
  }, [decks, subjectFilter, searchQuery]);

  const subjectCounts = useMemo(() => {
    const counts = { ALL: decks.length, MATHS: 0, PHYSICS: 0, CHEMISTRY: 0 };
    for (const d of decks) {
      const s = d.subject.toUpperCase();
      if (s === "MATHS") counts.MATHS += 1;
      else if (s === "PHYSICS") counts.PHYSICS += 1;
      else if (s === "CHEMISTRY") counts.CHEMISTRY += 1;
    }
    return counts;
  }, [decks]);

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

  // Keyboard shortcuts: Space to flip, 1-4 to rate
  useEffect(() => {
    if (!activeDeck || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setRevealed((r) => !r);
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

  const handleToggleSuspend = async (
    cardId: string,
    nextSuspended: boolean
  ) => {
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
    const theme = getSubjectTheme(activeDeck.subject);
    const totalActive = Math.max(
      1,
      studyQueue.length + sessionReviewed
    );
    const progressPct = Math.min(
      100,
      Math.round((sessionReviewed / totalActive) * 100)
    );

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveDeckId(null);
              setRevealed(false);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-forest)] transition hover:border-[var(--accent-forest)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Decks</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-muted)] tabular-nums">
            <Link
              href={`/playlists?subject=${encodeURIComponent(activeDeck.subject)}&chapter=${encodeURIComponent(activeDeck.chapter)}`}
              className="rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3 py-1 font-semibold text-[#2E740E] hover:bg-[#EDFBE2]"
            >
              Watch Video →
            </Link>
            <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[var(--accent-forest)]">
              Queue: {studyQueue.length}
            </span>
            <span>Reviewed: {sessionReviewed}</span>
          </div>
        </div>

        {/* Visual Subject Hero Header */}
        <div className="overflow-hidden rounded-3xl border border-[var(--border-rule)] bg-[var(--bg-surface)] shadow-sm">
          <div className="relative h-32 w-full overflow-hidden sm:h-40">
            <img
              src={theme.image}
              alt={`${theme.label} study deck artwork`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 sm:px-7">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8ce043] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#111315]">
                  {activeDeck.subject} • {activeDeck.chapter}
                </span>
                <h1 className="mt-1.5 font-serif text-xl font-semibold text-white sm:text-2xl">
                  {activeDeck.title}
                </h1>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm tabular-nums">
                {progressPct}% session
              </span>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="h-1.5 w-full bg-[var(--border-rule)]">
            <div
              className="h-full bg-gradient-to-r from-[#2e7d14] to-[#8ce043] transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-6 sm:p-8">
            {currentCard ? (
              <div key={currentCard.id} className="fc-enter space-y-6">
                {/* 3D Flipping Card */}
                <div className="fc-scene">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={
                      revealed
                        ? "Flashcard answer shown. Press Space or click to flip back."
                        : "Flashcard prompt shown. Press Space or click to reveal answer."
                    }
                    data-flipped={revealed ? "true" : "false"}
                    onClick={() => setRevealed((r) => !r)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setRevealed((r) => !r);
                      }
                    }}
                    className="fc-card grid min-h-[250px] cursor-pointer select-none rounded-2xl"
                  >
                    {/* Front Face */}
                    <div className="fc-face col-start-1 row-start-1 flex flex-col justify-between rounded-2xl border border-[var(--border-strong)] bg-gradient-to-br from-[var(--bg-paper)] via-[var(--bg-paper)] to-[var(--bg-subtle)]/60 p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          <Layers className="h-3.5 w-3.5 text-[var(--accent-forest)]" aria-hidden="true" />
                          Prompt
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)]">
                          <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Tap or Space to flip
                        </span>
                      </div>

                      <div className="my-6 text-lg leading-relaxed font-medium text-[var(--ink-primary)] sm:text-xl">
                        <MathText text={currentCard.front} />
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                        <span>Active Recall • FSRS</span>
                        <span className="font-semibold text-[var(--accent-forest)]">
                          Reveal Answer →
                        </span>
                      </div>
                    </div>

                    {/* Back Face */}
                    <div className="fc-face fc-face-back col-start-1 row-start-1 flex flex-col justify-between rounded-2xl border-2 border-[var(--accent-forest)]/45 bg-gradient-to-br from-[var(--bg-subtle)]/75 via-[var(--bg-paper)] to-[var(--bg-paper)] p-6 shadow-md sm:p-8">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-forest)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-on-forest)]">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          Answer
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)]">
                          <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Tap to view prompt
                        </span>
                      </div>

                      <div className="my-5 space-y-4">
                        <div className="text-xl font-semibold leading-snug text-[var(--ink-primary)]">
                          <MathText text={currentCard.back} />
                        </div>
                        <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)]/90 p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          <MathText text={currentCard.explanation} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                        <span>Rate recall below (keys 1–4)</span>
                        <span className="font-semibold text-[var(--accent-forest)]">
                          ↺ Flip back
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {!revealed ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-forest)] px-6 py-3 text-sm font-semibold text-[var(--accent-on-forest)] shadow-sm transition hover:bg-[var(--accent-forest-hover)] active:scale-[0.98]"
                    >
                      <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
                      <span>Reveal answer (Space)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSuspend(currentCard.id, true)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      <PauseCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Suspend card</span>
                    </button>
                  </div>
                ) : (
                  <div className="fc-enter space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Rate your recall (keys 1–4)
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {RATING_LABELS.map(
                        ({ rating, label, sublabel, keyHint, styleClass }) => (
                          <button
                            key={rating}
                            type="button"
                            disabled={submitting}
                            onClick={() => handleRate(rating)}
                            className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-60 ${styleClass}`}
                          >
                            <span>
                              {label}{" "}
                              <span className="ml-0.5 text-xs opacity-70">
                                ({keyHint})
                              </span>
                            </span>
                            <span className="text-[11px] font-normal opacity-80">
                              {sublabel}
                            </span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="fc-enter rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#8ce043]/30 text-[var(--accent-forest)]">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-serif text-2xl font-semibold text-[var(--ink-primary)]">
                  Deck caught up!
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                  Reviewed <strong>{sessionReviewed}</strong> card(s) this session.
                  {lastNextDue && (
                    <> Next scheduled review: {lastNextDue.slice(0, 10)}.</>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDeckId(null);
                    setRevealed(false);
                  }}
                  className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-forest)] px-6 text-sm font-semibold text-[var(--accent-on-forest)] transition hover:bg-[var(--accent-forest-hover)]"
                >
                  Explore more chapters →
                </button>
              </div>
            )}
          </div>
        </div>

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
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span
              className="h-[2px] w-5 bg-[var(--pencil-line)]"
              aria-hidden="true"
            />
            <span>Spaced Repetition (FSRS)</span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            Flashcards
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {decks.length} chapter decks • Flip cards in 3D and schedule reviews automatically.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--accent-forest)] hover:underline"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Review mistakes on Dashboard</span>
        </Link>
      </header>

      {/* Subject Visual Quick-Filter Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            {
              key: "MATHS",
              title: "Mathematics",
              count: subjectCounts.MATHS,
              img: "/images/flashcards-maths.jpg",
              alt: "Mathematics geometric and coordinate curves artwork",
            },
            {
              key: "PHYSICS",
              title: "Physics",
              count: subjectCounts.PHYSICS,
              img: "/images/flashcards-physics.svg",
              alt: "Physics prism refraction and orbital artwork",
            },
            {
              key: "CHEMISTRY",
              title: "Chemistry",
              count: subjectCounts.CHEMISTRY,
              img: "/images/flashcards-chemistry.jpg",
              alt: "Chemistry molecular rings and glassware artwork",
            },
          ] as const
        ).map((s) => {
          const active = subjectFilter === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() =>
                setSubjectFilter((prev) => (prev === s.key ? "ALL" : s.key))
              }
              className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                active
                  ? "border-[var(--accent-forest)] ring-2 ring-[var(--accent-forest)]/30"
                  : "border-[var(--border-rule)]"
              }`}
            >
              <div className="relative h-28 w-full overflow-hidden">
                <img
                  src={s.img}
                  alt={s.alt}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <div>
                    <p className="font-serif text-lg font-semibold text-white">
                      {s.title}
                    </p>
                    <p className="text-xs text-white/85">
                      {s.count} chapter decks
                    </p>
                  </div>
                  <span className="rounded-full bg-[#8ce043] px-2.5 py-0.5 text-[11px] font-bold text-[#111315]">
                    {active ? "Filtered ✓" : "Filter"}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "ALL", label: `All (${subjectCounts.ALL})` },
              { key: "MATHS", label: `Maths (${subjectCounts.MATHS})` },
              { key: "PHYSICS", label: `Physics (${subjectCounts.PHYSICS})` },
              {
                key: "CHEMISTRY",
                label: `Chemistry (${subjectCounts.CHEMISTRY})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubjectFilter(tab.key)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition ${
                subjectFilter === tab.key
                  ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                  : "border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-forest)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="relative flex w-full items-center sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapter..."
            className="min-h-[40px] w-full rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] pl-9 pr-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-forest)] focus:outline-none"
          />
        </label>
      </div>

      {filteredDecks.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No flashcard decks match your current filter.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((d) => {
            const theme = getSubjectTheme(d.subject);
            const total = Math.max(1, d.cards.length);
            const mastered = Math.max(0, total - d.dueCount - d.newCount);
            const masteryPct = Math.round((mastered / total) * 100);

            return (
              <article
                key={d.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-forest)]/50 hover:shadow-md"
              >
                <div>
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={theme.image}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.pillClass}`}
                      >
                        {d.subject}
                      </span>
                      {d.isSample && (
                        <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-marigold-ink)]">
                          SAMPLE
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-semibold text-[var(--accent-forest)]">
                      {d.chapter}
                    </p>
                    <h2 className="mt-1 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                      {d.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                      {d.description}
                    </p>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] tabular-nums">
                        <span>
                          Due: <strong className="text-[var(--ink-primary)]">{d.dueCount}</strong> •
                          New: <strong className="text-[var(--ink-primary)]">{d.newCount}</strong>
                        </span>
                        <span>{d.cards.length} cards</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-rule)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-forest)] transition-all duration-300"
                          style={{ width: `${masteryPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[var(--border-rule)] px-5 py-3.5">
                  <span className="text-[11px] text-[var(--ink-muted)]">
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
                    className="inline-flex min-h-[38px] items-center rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)] transition hover:bg-[var(--accent-forest-hover)] active:scale-[0.97]"
                  >
                    Study deck →
                  </button>
                </div>
              </article>
            );
          })}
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
