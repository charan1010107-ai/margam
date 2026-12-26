"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Circle,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Grid,
  AlertCircle,
} from "lucide-react";
import { MathText } from "@/components/MathText";

export interface RunnerQuestionItem {
  questionId: string;
  subject: "MATHS" | "PHYSICS" | "CHEMISTRY";
  chapter: string;
  difficulty: string;
  sourceTitle?: string;
  stem: string;
  options: Array<{ id: string; text: string }>;
  selectedOptionId: string | null;
  markedForReview: boolean;
  visited: boolean;
  timeSpentSeconds?: number;
}

interface TestRunnerViewProps {
  attemptId: string;
  testTitle: string;
  initialRevision: number;
  initialRemainingSeconds: number;
  questions: RunnerQuestionItem[];
}

type SaveState = "saved" | "saving" | "offline" | "conflict";

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function TestRunnerView({
  attemptId,
  testTitle,
  initialRevision,
  initialRemainingSeconds,
  questions: initialQuestions,
}: TestRunnerViewProps) {
  const router = useRouter();
  const submitDialogRef = useRef<HTMLDialogElement | null>(null);

  const [questions, setQuestions] = useState(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revision, setRevision] = useState(initialRevision);
  const [remaining, setRemaining] = useState(initialRemainingSeconds);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [trackTime, setTrackTime] = useState(true);
  const [activeQSec, setActiveQSec] = useState(
    initialQuestions[0]?.timeSpentSeconds ?? 0
  );
  const timeByQRef = useRef<Record<string, number>>(
    Object.fromEntries(
      initialQuestions.map((q) => [q.questionId, q.timeSpentSeconds ?? 0])
    )
  );

  const currentQ = questions[currentIndex]!;
  const subjects = Array.from(new Set(questions.map((q) => q.subject)));

  // Warn on unsaved / pending save
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (saveState === "saving" || saveState === "offline") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [saveState]);

  const handleFinalize = useCallback(async () => {
    setSubmitting(true);
    try {
      if (trackTime) {
        const q = questions[currentIndex];
        if (q) {
          await fetch(`/api/attempts/${attemptId}/save`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId: q.questionId,
              selectedOptionId: q.selectedOptionId,
              markedForReview: q.markedForReview,
              visited: true,
              timeSpentSeconds: timeByQRef.current[q.questionId] ?? 0,
              expectedRevision: revision,
            }),
          }).catch(() => {});
        }
      }
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
      });
      if (res.ok) {
        router.push(`/attempts/${attemptId}/result`);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, currentIndex, questions, revision, router, trackTime]);

  // Sync displayed per-question timer when switching questions
  useEffect(() => {
    const activeId = questions[currentIndex]?.questionId;
    setActiveQSec(activeId ? (timeByQRef.current[activeId] ?? 0) : 0);
  }, [currentIndex, questions]);

  // Server-anchored countdown timer + optional per-question time tracker
  useEffect(() => {
    const timer = setInterval(() => {
      if (trackTime) {
        const activeId = questions[currentIndex]?.questionId;
        if (activeId) {
          const nextSec = (timeByQRef.current[activeId] ?? 0) + 1;
          timeByQRef.current[activeId] = nextSec;
          setActiveQSec(nextSec);
        }
      }
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timer);
          void handleFinalize();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentIndex, handleFinalize, questions, trackTime]);

  const persistChange = async (
    questionId: string,
    selectedOptionId: string | null,
    markedForReview: boolean
  ) => {
    setSaveState("saving");
    setSaveError(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/save`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedOptionId,
          markedForReview,
          visited: true,
          ...(trackTime
            ? { timeSpentSeconds: timeByQRef.current[questionId] ?? 0 }
            : {}),
          expectedRevision: revision,
        }),
      });
      const data = (await res.json()) as {
        revision?: number;
        currentRevision?: number;
        expired?: boolean;
        finalized?: boolean;
        error?: string;
      };

      if (res.status === 409) {
        if (data.expired || data.finalized) {
          router.push(`/attempts/${attemptId}/result`);
          return;
        }
        if (typeof data.currentRevision === "number") {
          setRevision(data.currentRevision);
        }
        setSaveState("conflict");
        setSaveError(data.error ?? "Updated from another tab. Reload to sync.");
        return;
      }

      if (!res.ok) {
        setSaveState("offline");
        setSaveError(data.error ?? "Could not save. Retry.");
        return;
      }

      if (typeof data.revision === "number") {
        setRevision(data.revision);
      }
      setSaveState("saved");
    } catch {
      setSaveState("offline");
      setSaveError("Offline — changes not yet synced.");
    }
  };

  const updateCurrent = (
    patch: Partial<Pick<RunnerQuestionItem, "selectedOptionId" | "markedForReview">>
  ) => {
    const nextSelected =
      patch.selectedOptionId !== undefined
        ? patch.selectedOptionId
        : currentQ.selectedOptionId;
    const nextMarked =
      patch.markedForReview !== undefined
        ? patch.markedForReview
        : currentQ.markedForReview;

    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === currentIndex
          ? {
              ...q,
              selectedOptionId: nextSelected,
              markedForReview: nextMarked,
              visited: true,
            }
          : q
      )
    );

    void persistChange(currentQ.questionId, nextSelected, nextMarked);
  };

  const goTo = (idx: number) => {
    setCurrentIndex(idx);
    setPaletteOpen(false);
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, visited: true } : q))
    );
  };

  const answeredCount = questions.filter((q) => Boolean(q.selectedOptionId)).length;
  const flaggedCount = questions.filter((q) => q.markedForReview).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="min-h-screen bg-[var(--bg-paper)] pb-24 lg:pb-8">
      {/* Top Runner Header */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-rule)] bg-[var(--bg-surface)] px-[18px] py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-lg font-semibold text-[var(--ink-primary)] sm:text-xl">
              {testTitle}
            </h1>
            <p className="text-xs text-[var(--ink-muted)]" aria-live="polite">
              {saveState === "saving" && "Saving…"}
              {saveState === "saved" && "Saved"}
              {saveState === "offline" && "Offline — retry needed"}
              {saveState === "conflict" && "Sync conflict"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-pressed={trackTime}
              onClick={() => setTrackTime((t) => !t)}
              title="Optional: track seconds spent per question for Time-Sink analysis"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                trackTime
                  ? "border-[#3B8B16]/30 bg-[#EDFBE2] text-[#2E740E]"
                  : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-muted)]"
              }`}
            >
              <span>Time/Q: {trackTime ? "On" : "Off"}</span>
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              <Clock className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
              <span>{formatTimer(remaining)}</span>
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen((o) => !o)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 text-xs font-semibold text-[var(--ink-primary)] lg:hidden"
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
              <span>Palette</span>
            </button>

            <button
              type="button"
              onClick={() => submitDialogRef.current?.showModal()}
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
            >
              Finish test
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1200px] gap-6 px-[18px] pt-6 sm:px-6 lg:grid-cols-[1fr_290px]">
        {/* Question Area */}
        <section className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 sm:p-8">
          {/* Subject switcher */}
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-rule)] pb-3">
            {subjects.map((sub) => {
              const firstIdx = questions.findIndex((q) => q.subject === sub);
              const isCurrentSub = currentQ.subject === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => firstIdx >= 0 && goTo(firstIdx)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                    isCurrentSub
                      ? "bg-[#111315] text-white"
                      : "bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:bg-[#EDFBE2]/60"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--ink-primary)]">
                Question {currentIndex + 1} of {questions.length}
              </span>
              {trackTime && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                    activeQSec >= 90
                      ? "bg-[var(--error-bg)] text-[var(--error-rust)]"
                      : activeQSec >= 67
                        ? "bg-[#fffbeb] text-[#92400e]"
                        : "bg-[#EDFBE2] text-[#2E740E]"
                  }`}
                  title="Optional live per-question stopwatch (EAPCET target ~67s)"
                >
                  Q-Time: {Math.floor(activeQSec / 60)}:
                  {String(activeQSec % 60).padStart(2, "0")}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {currentQ.sourceTitle && (
                <span className="inline-flex items-center rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E740E] ring-1 ring-[#3B8B16]/20">
                  {currentQ.sourceTitle}
                </span>
              )}
              <span>
                {currentQ.chapter} • {currentQ.difficulty}
              </span>
            </div>
          </div>

          <div className="mt-4 text-lg leading-relaxed text-[var(--ink-primary)]">
            <MathText text={currentQ.stem} />
          </div>

          <fieldset className="mt-5 space-y-3">
            <legend className="sr-only">Answer choices</legend>
            {currentQ.options.map((opt, idx) => {
              const chosen = currentQ.selectedOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`flex min-h-[50px] cursor-pointer items-center gap-3.5 rounded-2xl border px-4 py-3 text-base transition-all ${
                    chosen
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${currentQ.questionId}`}
                    value={opt.id}
                    checked={chosen}
                    onChange={() =>
                      updateCurrent({ selectedOptionId: opt.id })
                    }
                    className="h-4 w-4 accent-[var(--accent-forest)]"
                  />
                  <span
                    className={`font-mono text-sm font-semibold ${
                      chosen ? "text-white/75" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span
                    className={`flex-1 ${
                      chosen ? "text-white" : "text-[var(--ink-primary)]"
                    }`}
                  >
                    <MathText text={opt.text} />
                  </span>
                </label>
              );
            })}
          </fieldset>

          {saveError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-xs text-[var(--error-rust)]"
            >
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {saveError}
              </span>
              <button
                type="button"
                onClick={() =>
                  persistChange(
                    currentQ.questionId,
                    currentQ.selectedOptionId,
                    currentQ.markedForReview
                  )
                }
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCurrent({ selectedOptionId: null })}
                disabled={!currentQ.selectedOptionId}
                className="min-h-[42px] rounded-xl border border-[var(--border-rule)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] disabled:opacity-40"
              >
                Clear response
              </button>
              <button
                type="button"
                aria-pressed={currentQ.markedForReview}
                onClick={() =>
                  updateCurrent({ markedForReview: !currentQ.markedForReview })
                }
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold ${
                  currentQ.markedForReview
                    ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)] text-[var(--accent-marigold-ink)]"
                    : "border-[var(--border-rule)] text-[var(--ink-primary)]"
                }`}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {currentQ.markedForReview ? "Marked for review" : "Mark for review"}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => goTo(currentIndex - 1)}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={currentIndex >= questions.length - 1}
                onClick={() => goTo(currentIndex + 1)}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)] disabled:opacity-40"
              >
                <span>Save &amp; Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Question Palette (collapsible on mobile, always visible on lg) */}
        <aside
          className={`${
            paletteOpen ? "block" : "hidden"
          } rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 lg:block`}
        >
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            Question Palette
          </h2>

          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const answered = Boolean(q.selectedOptionId);
              const flagged = q.markedForReview;
              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Question ${idx + 1}: ${
                    flagged
                      ? "Flagged"
                      : answered
                        ? "Answered"
                        : q.visited
                          ? "Unanswered"
                          : "Unvisited"
                  }`}
                  className={`flex h-10 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums ${
                    isCurrent ? "ring-2 ring-[var(--focus-ring)]" : ""
                  } ${
                    flagged
                      ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)] text-[var(--accent-marigold-ink)]"
                      : answered
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--ink-secondary)]">
            <p className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[var(--accent-forest)]" aria-hidden="true" />
              <span>Answered: {answeredCount}</span>
            </p>
            <p className="flex items-center gap-2">
              <Flag className="h-3.5 w-3.5 text-[var(--accent-marigold-ink)]" aria-hidden="true" />
              <span>Flagged: {flaggedCount}</span>
            </p>
            <p className="flex items-center gap-2">
              <Circle className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Unanswered: {unansweredCount}</span>
            </p>
          </div>
        </aside>
      </main>

      {/* Final Submit Confirmation Dialog */}
      <dialog
        ref={submitDialogRef}
        aria-labelledby="submit-dialog-title"
        className="m-auto w-[calc(100%-24px)] max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--ink-primary)] shadow-xl"
      >
        <h2 id="submit-dialog-title" className="font-serif text-xl font-semibold">
          Submit your test?
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Once submitted, your answers are scored and locked.
        </p>
        <dl className="mt-4 space-y-1.5 rounded-xl bg-[var(--bg-paper)] p-4 text-sm">
          <div className="flex justify-between">
            <dt>Answered</dt>
            <dd className="font-semibold tabular-nums">{answeredCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Unanswered</dt>
            <dd className="font-semibold tabular-nums">{unansweredCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Flagged for review</dt>
            <dd className="font-semibold tabular-nums">{flaggedCount}</dd>
          </div>
        </dl>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => submitDialogRef.current?.close()}
            className="min-h-[44px] rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium"
          >
            Continue test
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleFinalize}
            className="min-h-[44px] rounded-xl bg-[var(--accent-forest)] px-5 text-sm font-semibold text-[var(--accent-on-forest)]"
          >
            {submitting ? "Submitting…" : "Confirm submit"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
