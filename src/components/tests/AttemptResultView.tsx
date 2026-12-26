"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Bookmark, RotateCcw, Trophy, TrendingUp } from "lucide-react";
import type { TopicBreakdownRow } from "@/lib/test-scoring";
import { predictEapcetRank, type SubjectScoreStat } from "@/lib/rank-predictor";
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
  sourceTitle?: string;
  timeSpentSeconds?: number;
}

function formatSec(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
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

      {/* Expected EAPCET Rank & Score Predictor */}
      {(() => {
        const subjectList: Array<"MATHS" | "PHYSICS" | "CHEMISTRY"> = [
          "MATHS",
          "PHYSICS",
          "CHEMISTRY",
        ];
        const subjectStats: SubjectScoreStat[] = subjectList
          .map((sub) => {
            const subReviews = reviews.filter((r) => r.subject === sub);
            const correct = subReviews.filter((r) => r.isCorrect).length;
            const skipped = subReviews.filter((r) => r.selectedOptionId === null).length;
            const incorrect = subReviews.length - correct - skipped;
            return {
              subject: sub,
              correct,
              incorrect,
              skipped,
              total: subReviews.length,
            };
          })
          .filter((s) => s.total > 0);

        const prediction = predictEapcetRank({
          score,
          maxScore,
          subjectStats,
        });

        return (
          <section
            aria-labelledby="rank-predictor-heading"
            className="grid gap-4 lg:grid-cols-12"
          >
            {/* Lime-Green Rank Band Card */}
            <div className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#8BE148] via-[#65C92A] to-[#3B8B16] p-6 text-white shadow-sm lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {prediction.isProjected
                      ? "Projected EAPCET Rank"
                      : "Expected EAPCET Rank"}
                  </span>
                </span>
                <span className="rounded-full bg-[#111315]/80 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  ~{prediction.percentileEstimate}ile
                </span>
              </div>

              <div className="my-4">
                <h2
                  id="rank-predictor-heading"
                  className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  {prediction.rankBand}
                </h2>
                <p className="mt-1.5 text-xs text-white/90">
                  {prediction.isProjected
                    ? `Scaled to 160-mark EAPCET pattern (${prediction.normalizedScore160}/160 equivalent from ${score}/${maxScore})`
                    : `Based on ${score}/160 marks • ${
                        prediction.qualified
                          ? "Qualified (≥25%)"
                          : "Below 25% qualifying mark (40/160)"
                      }`}
                </p>
              </div>

              {prediction.nextMilestoneScore !== null && prediction.marksNeededForNext > 0 && (
                <div className="rounded-2xl bg-black/15 px-3.5 py-2.5 text-xs">
                  <p className="font-semibold">
                    +{prediction.marksNeededForNext} marks away from{" "}
                    {prediction.nextMilestoneLabel} ({prediction.nextMilestoneScore}/160)
                  </p>
                </div>
              )}
            </div>

            {/* White Subject Score & Boost Card */}
            <div className="flex flex-col justify-between rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                    Subject Score Breakdown
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    <strong>Caution:</strong> Predictive estimate only, based on previous years&rsquo; (2024–2025) TG EAPCET data. Actual rank may change with shift normalization, paper difficulty, and total candidates.
                  </p>
                </div>
                {prediction.bestBoostSubject && prediction.bestBoostPotential > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EDFBE2] px-3 py-1 text-xs font-semibold text-[#2E740E]">
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    Fastest gain: {prediction.bestBoostSubject} (+{prediction.bestBoostPotential} Qs)
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {subjectStats.map((s) => {
                  const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                  return (
                    <div
                      key={s.subject}
                      className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[var(--ink-primary)]">{s.subject}</span>
                        <span className="font-mono text-[#2E740E]">
                          {s.correct}/{s.total}
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EDFBE2]">
                        <div
                          className="h-full rounded-full bg-[#65C92A]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        {pct}% accuracy • {s.incorrect} wrong • {s.skipped} skipped
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })()}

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

      {/* Optional Time-Sink Detector & Speed Analyser */}
      {(() => {
        const timed = reviews
          .map((r, idx) => ({ ...r, qNum: idx + 1, sec: r.timeSpentSeconds ?? 0 }))
          .filter((r) => r.sec > 0);
        if (timed.length === 0) return null;
        const avgSec = Math.round(
          timed.reduce((sum, r) => sum + r.sec, 0) / timed.length
        );
        const fastRight = timed.filter((r) => r.isCorrect && r.sec < 67).length;
        const slowRight = timed.filter((r) => r.isCorrect && r.sec >= 67).length;
        const fastWrong = timed.filter(
          (r) => !r.isCorrect && r.selectedOptionId !== null && r.sec < 45
        ).length;
        const timeSinks = timed
          .filter((r) => r.sec >= 90)
          .sort((a, b) => b.sec - a.sec)
          .slice(0, 5);
        const slowWrongCount = timed.filter(
          (r) => !r.isCorrect && r.sec >= 90
        ).length;
        const slowest = [...timed].sort((a, b) => b.sec - a.sec).slice(0, 5);
        const subjectPace = (["MATHS", "PHYSICS", "CHEMISTRY"] as const)
          .map((sub) => {
            const subItems = timed.filter((r) => r.subject === sub);
            if (subItems.length === 0) return null;
            const subAvg = Math.round(
              subItems.reduce((s, r) => s + r.sec, 0) / subItems.length
            );
            return { sub, subAvg, count: subItems.length };
          })
          .filter((x): x is { sub: "MATHS" | "PHYSICS" | "CHEMISTRY"; subAvg: number; count: number } => x !== null);

        return (
          <section
            aria-labelledby="time-sink-heading"
            className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="time-sink-heading"
                  className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
                >
                  Time-Sink Detector &amp; Speed Analyser
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  EAPCET pace target: ~67s/question • Questions &ge; 90s are flagged as time-sinks
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[#EDFBE2] px-3 py-1 text-[#2E740E]">
                  Avg pace: {formatSec(avgSec)}/Q
                </span>
                <span
                  className={`rounded-full px-3 py-1 ${
                    timeSinks.length > 0
                      ? "bg-[var(--error-bg)] text-[var(--error-rust)]"
                      : "bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {timeSinks.length} Time-Sink{timeSinks.length === 1 ? "" : "s"} (&ge;90s)
                </span>
              </div>
            </div>

            {/* Speed x Accuracy 4-Quadrant Summary */}
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#3B8B16]/25 bg-[#EDFBE2]/60 p-3 text-xs">
                <p className="font-semibold text-[#2E740E]">Fast &amp; Right (&lt;67s)</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-[#111315]">
                  {fastRight} Qs
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Exam-ready speed</p>
              </div>
              <div className="rounded-2xl border border-[#d97706]/25 bg-[#fffbeb]/80 p-3 text-xs">
                <p className="font-semibold text-[#92400e]">Slow &amp; Right (&ge;67s)</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-[#111315]">
                  {slowRight} Qs
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Needs shortcut practice</p>
              </div>
              <div className="rounded-2xl border border-[#d97706]/25 bg-[#fffbeb]/60 p-3 text-xs">
                <p className="font-semibold text-[#92400e]">Rush Errors (&lt;45s)</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-[#111315]">
                  {fastWrong} Qs
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Slow down &amp; verify</p>
              </div>
              <div className="rounded-2xl border border-[var(--error-rust)]/30 bg-[var(--error-bg)]/60 p-3 text-xs">
                <p className="font-semibold text-[var(--error-rust)]">Critical Time-Sinks (&ge;90s)</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-[#111315]">
                  {slowWrongCount} Qs
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Skip earlier in CBT</p>
              </div>
            </div>

            {subjectPace.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {subjectPace.map((sp) => (
                  <span
                    key={sp.sub}
                    className="rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1 font-medium text-[var(--ink-secondary)] tabular-nums"
                  >
                    {sp.sub}: <strong className="text-[var(--ink-primary)]">{formatSec(sp.subAvg)}/Q</strong> ({sp.count} Qs)
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {slowest.map((item) => (
                <div
                  key={item.questionId}
                  className={`flex flex-col justify-between rounded-2xl border p-3 text-xs ${
                    item.sec >= 90 && !item.isCorrect
                      ? "border-[var(--error-rust)]/40 bg-[var(--error-bg)]/50"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between font-semibold">
                      <span>Q{item.qNum} • {item.subject}</span>
                      <span className="font-mono text-[#111315]">{formatSec(item.sec)}</span>
                    </div>
                    <p className="mt-1 truncate text-[var(--ink-muted)]">{item.chapter}</p>
                    <p
                      className={`mt-1 font-semibold ${
                        item.selectedOptionId === null
                          ? "text-[var(--ink-muted)]"
                          : item.isCorrect
                            ? "text-[#2E740E]"
                            : "text-[var(--error-rust)]"
                      }`}
                    >
                      {item.selectedOptionId === null
                        ? "Skipped"
                        : item.isCorrect
                          ? "Correct"
                          : "Incorrect (Time-Sink)"}
                    </p>
                  </div>
                  <Link
                    href={`/flashcards?subject=${encodeURIComponent(item.subject)}&chapter=${encodeURIComponent(item.chapter)}`}
                    className="mt-2 inline-flex text-[11px] font-semibold text-[#2E740E] hover:underline"
                  >
                    Fix with Flashcards →
                  </Link>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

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
                className={`min-h-[38px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                  filter === code
                    ? "border-[#111315] bg-[#111315] text-white"
                    : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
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
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span>
                    Q{idx + 1} • {r.subject} • {r.chapter}
                  </span>
                  {r.sourceTitle && (
                    <span className="inline-flex items-center rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E740E] ring-1 ring-[#3B8B16]/20">
                      {r.sourceTitle}
                    </span>
                  )}
                  {(r.timeSpentSeconds ?? 0) > 0 && (
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                        (r.timeSpentSeconds ?? 0) >= 90
                          ? "bg-[var(--error-bg)] text-[var(--error-rust)]"
                          : "bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {formatSec(r.timeSpentSeconds ?? 0)}
                    </span>
                  )}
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

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/flashcards?subject=${encodeURIComponent(r.subject)}&chapter=${encodeURIComponent(r.chapter)}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#3B8B16]/30 bg-[#8ce043]/25 px-3 text-xs font-semibold text-[#111315] hover:bg-[#8ce043]/45"
                  >
                    1-Click Flashcards →
                  </Link>
                  <Link
                    href={`/playlists?subject=${encodeURIComponent(r.subject)}&chapter=${encodeURIComponent(r.chapter)}`}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3 text-xs font-semibold text-[#2E740E] hover:bg-[#EDFBE2]"
                  >
                    Watch video →
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleBookmark(r.questionId)}
                    aria-pressed={r.bookmarked}
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 text-xs font-semibold ${
                      r.bookmarked
                        ? "border-[#111315] bg-[#111315] text-white"
                        : "border-[var(--border-rule)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        r.bookmarked ? "fill-white text-white" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>{r.bookmarked ? "Saved to Flashcards" : "Save to Flashcards"}</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 text-base text-[var(--ink-primary)]">
                <MathText text={r.stem} />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {r.options.map((opt, optIdx) => {
                  const isCorrectOpt = opt.id === r.correctOptionId;
                  const isChosenOpt = opt.id === r.selectedOptionId;
                  const isWrongChosen = isChosenOpt && !isCorrectOpt;
                  return (
                    <div
                      key={opt.id}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                        isCorrectOpt
                          ? "border-[#3B8B16] bg-[#EDFBE2]/80 text-[#111315]"
                          : isWrongChosen
                            ? "border-[var(--error-rust)] bg-[var(--error-bg)] text-[#111315]"
                            : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      <span className="font-mono text-xs font-bold">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      <span className="flex-1">
                        <MathText text={opt.text} />
                      </span>
                      {isCorrectOpt && (
                        <span className="shrink-0 rounded-full bg-[#3B8B16] px-2 py-0.5 text-[10px] font-semibold text-white">
                          Answer
                        </span>
                      )}
                      {isWrongChosen && (
                        <span className="shrink-0 rounded-full bg-[var(--error-rust)] px-2 py-0.5 text-[10px] font-semibold text-white">
                          Your pick
                        </span>
                      )}
                    </div>
                  );
                })}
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
