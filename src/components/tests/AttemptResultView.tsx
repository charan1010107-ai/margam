"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Bookmark, RotateCcw } from "lucide-react";
import type { TopicBreakdownRow } from "@/lib/test-scoring";
import { MathText } from "@/components/MathText";

export interface ResultQuestionReview {
  questionId: string;
  subject: string;
  chapter: string;
  stem: string;
  options: Array<{ id: string; text: string }>;
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  explanation: string;
  bookmarked: boolean;
}

interface AttemptResultViewProps {
  testId: string;
  testTitle: string;
  status: "SUBMITTED" | "EXPIRED";
  score: number;
  maxScore: number;
  attemptedCount: number;
  skippedCount: number;
  correctCount: number;
  incorrectCount: number;
  elapsedMinutes: number;
  topicBreakdown: TopicBreakdownRow[];
  reviews: ResultQuestionReview[];
}

export function AttemptResultView({
  testId,
  testTitle,
  status,
  score,
  maxScore,
  attemptedCount,
  skippedCount,
  correctCount,
  incorrectCount,
  elapsedMinutes,
  topicBreakdown,
  reviews: initialReviews,
}: AttemptResultViewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "MISTAKES" | "SKIPPED">("ALL");
  const [reviews, setReviews] = useState(initialReviews);
  const [retrying, setRetrying] = useState(false);

  const accuracy =
    attemptedCount > 0
      ? `${Math.round((correctCount / attemptedCount) * 1000) / 10}%`
      : "—";

  const filteredReviews = reviews.filter((r) => {
    if (filter === "MISTAKES") return r.selectedOptionId !== null && !r.isCorrect;
    if (filter === "SKIPPED") return r.selectedOptionId === null;
    return true;
  });

  const handleBookmark = async (questionId: string) => {
    const res = await fetch("/api/daily/bookmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
    });
    if (res.ok) {
      const { bookmarked } = (await res.json()) as { bookmarked: boolean };
      setReviews((prev) =>
        prev.map((r) => (r.questionId === questionId ? { ...r, bookmarked } : r))
      );
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await fetch("/api/tests/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId }),
      });
      if (res.ok) {
        const { attemptId } = (await res.json()) as { attemptId: string };
        router.push(`/attempts/${attemptId}`);
      }
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <Link
            href="/tests"
            className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)] hover:underline"
          >
            ← All Tests
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)]">
            {testTitle}
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Status: {status} • Elapsed: {elapsedMinutes} min
          </p>
        </div>

        <button
          type="button"
          disabled={retrying}
          onClick={handleRetry}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 text-sm font-semibold text-[var(--accent-on-forest)]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{retrying ? "Starting…" : "Retry as new attempt"}</span>
        </button>
      </div>

      {/* Summary metrics */}
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <dt className="text-xs text-[var(--ink-muted)]">Score</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[var(--accent-forest)]">
            {score}/{maxScore}
          </dd>
        </div>
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <dt className="text-xs text-[var(--ink-muted)]">Accuracy</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums">
            {accuracy}
          </dd>
        </div>
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <dt className="text-xs text-[var(--ink-muted)]">Correct</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[var(--accent-forest)]">
            {correctCount}
          </dd>
        </div>
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <dt className="text-xs text-[var(--ink-muted)]">Incorrect</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[var(--error-rust)]">
            {incorrectCount}
          </dd>
        </div>
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <dt className="text-xs text-[var(--ink-muted)]">Skipped</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums">
            {skippedCount}
          </dd>
        </div>
      </dl>

      {/* Topic Breakdown */}
      <section aria-labelledby="topic-heading">
        <h2
          id="topic-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Topic Breakdown
        </h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] text-xs uppercase text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Subject &amp; Chapter</th>
                <th className="px-4 py-3">Correct</th>
                <th className="px-4 py-3">Incorrect</th>
                <th className="px-4 py-3">Skipped</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {topicBreakdown.map((t) => (
                <tr key={`${t.subject}-${t.chapterId}`}>
                  <td className="px-4 py-3 font-medium">
                    {t.subject} • {t.chapterEn}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--accent-forest)]">
                    {t.correct}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--error-rust)]">
                    {t.incorrect}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{t.skipped}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Question Review */}
      <section aria-labelledby="review-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="review-heading"
            className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
          >
            Question Review
          </h2>
          <div className="flex gap-2">
            {(
              [
                ["ALL", "All"],
                ["MISTAKES", "Mistakes"],
                ["SKIPPED", "Skipped"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={filter === code}
                onClick={() => setFilter(code)}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold ${
                  filter === code
                    ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                    : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredReviews.map((r, idx) => (
            <article
              key={r.questionId}
              className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>
                    Q{idx + 1} • {r.subject} • {r.chapter}
                  </span>
                  {r.selectedOptionId === null ? (
                    <span className="text-[var(--ink-muted)]">Skipped</span>
                  ) : r.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent-forest)]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--error-rust)]">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Incorrect
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleBookmark(r.questionId)}
                  aria-pressed={r.bookmarked}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      r.bookmarked
                        ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                        : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{r.bookmarked ? "Saved" : "Save for revision"}</span>
                </button>
              </div>

              <div className="mt-3 text-base text-[var(--ink-primary)]">
                <MathText text={r.stem} />
              </div>

              <div className="mt-3 rounded-xl bg-[var(--bg-paper)] p-3.5 text-sm">
                <p className="font-semibold text-[var(--accent-forest)]">
                  Reviewed explanation:
                </p>
                <div className="mt-1 text-[var(--ink-primary)]">
                  <MathText text={r.explanation} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
