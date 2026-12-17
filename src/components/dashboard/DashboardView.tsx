"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  CheckCircle2,
  AlertCircle,
  Flag,
  Flame,
  CalendarDays,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { StreakSummary } from "@/lib/ist";
import type { DailyAssignmentView } from "@/lib/daily-service";
import { MathText } from "@/components/MathText";
import { AskMargiPanel } from "@/components/AskMargiPanel";
import { MargiSpeakingSvg } from "@/components/MargiSpeakingSvg";

interface SubjectPerf {
  subject: string;
  correct: number;
  attempted: number;
}

interface RecentMistake {
  questionId: string;
  subject: string;
  chapter: string;
  istDate: string;
}

interface DashboardViewProps {
  locale: Locale;
  nickname: string | null;
  examTarget: "AP" | "TG" | "BOTH";
  istDate: string;
  streak: StreakSummary;
  assignments: DailyAssignmentView[];
  performance: SubjectPerf[];
  recentMistakes: RecentMistake[];
}

export function DashboardView({
  locale,
  nickname,
  examTarget: initialExam,
  istDate,
  streak: initialStreak,
  assignments: initialAssignments,
  performance,
  recentMistakes,
}: DashboardViewProps) {
  const router = useRouter();
  const [examTarget, setExamTarget] = useState(initialExam);
  const [streak, setStreak] = useState(initialStreak);
  const [assignments, setAssignments] = useState(initialAssignments);

  const firstUnfinished =
    assignments.find((a) => a.available && !a.submission)?.subject ??
    assignments[0]?.subject ??
    "MATHS";
  const [activeSubject, setActiveSubject] = useState(firstUnfinished);

  const [selectedByAssign, setSelectedByAssign] = useState<
    Record<string, string>
  >({});
  const [retryResultByAssign, setRetryResultByAssign] = useState<
    Record<string, { isCorrect: boolean; selectedOptionId: string }>
  >({});
  const [isPendingRefresh, startRefreshTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMonth, setShowMonth] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const active =
    assignments.find((a) => a.subject === activeSubject) ?? assignments[0];

  const availableCount = assignments.filter((a) => a.available).length;
  const solvedCount = assignments.filter((a) => Boolean(a.submission)).length;

  const handleExamChange = async (nextExam: "AP" | "TG" | "BOTH") => {
    setExamTarget(nextExam);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examTarget: nextExam }),
    });
    startRefreshTransition(() => {
      router.refresh();
    });
  };

  const handleSubmit = async (retryUnscored = false) => {
    if (!active?.assignmentId) return;
    const selectedOptionId = selectedByAssign[active.assignmentId];
    if (!selectedOptionId) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/daily/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: active.assignmentId,
          selectedOptionId,
          locale,
          retryUnscored,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        isCorrect?: boolean;
        selectedOptionId?: string;
        correctOptionId?: string;
        explanation?: string;
        streak?: StreakSummary;
        retryUnscored?: boolean;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not submit answer.");
        return;
      }

      if (data.retryUnscored && active.assignmentId) {
        setRetryResultByAssign((prev) => ({
          ...prev,
          [active.assignmentId!]: {
            isCorrect: Boolean(data.isCorrect),
            selectedOptionId: data.selectedOptionId ?? selectedOptionId,
          },
        }));
      } else {
        setAssignments((prev) =>
          prev.map((a) =>
            a.assignmentId === active.assignmentId
              ? {
                  ...a,
                  submission: {
                    selectedOptionId: data.selectedOptionId ?? selectedOptionId,
                    isCorrect: Boolean(data.isCorrect),
                    correctOptionId: data.correctOptionId ?? "",
                    explanation: data.explanation ?? "",
                    submittedAt: new Date().toISOString(),
                  },
                }
              : a
          )
        );
        if (data.streak) setStreak(data.streak);
      }
    } catch {
      setError("Network error while submitting. Your selection is kept.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookmark = async (questionId: string) => {
    const res = await fetch("/api/daily/bookmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
    });
    if (res.ok) {
      const { bookmarked } = (await res.json()) as { bookmarked: boolean };
      setAssignments((prev) =>
        prev.map((a) =>
          a.question?.id === questionId
            ? { ...a, question: { ...a.question, bookmarked } }
            : a
        )
      );
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active?.question?.id || reportReason.trim().length < 3) return;
    const res = await fetch("/api/daily/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: active.question.id,
        reason: reportReason.trim(),
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setReportReason("");
      setReportOpen(false);
    }
  };

  const nextSubject = assignments.find(
    (a) => a.subject !== activeSubject && a.available && !a.submission
  );
  const unfinishedSubject = assignments.find(
    (a) => a.available && !a.submission
  );
  const weakSubject = performance
    .filter((p) => p.attempted >= 2 && p.correct / p.attempted < 0.6)
    .sort((a, b) => a.correct / a.attempted - b.correct / b.attempted)[0];

  return (
    <div className="space-y-10">
      {/* Compact editorial header with pencil accent */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
            <span>{istDate} (IST)</span>
            <span className="text-[var(--ink-muted)]">•</span>
            <span className="tabular-nums text-[var(--ink-primary)]">
              {solvedCount}/{availableCount} completed
            </span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {nickname ? `Today’s notebook, ${nickname}` : "Today’s notebook"}
          </h1>
        </div>

        <div
          role="group"
          aria-label="Exam target"
          className="inline-flex rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-1"
        >
          {(["AP", "TG", "BOTH"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={examTarget === code}
              onClick={() => handleExamChange(code)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                examTarget === code
                  ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </header>

      {/* Top Grid: Narrow Streak Column + Wide Ruled Notebook Exercise */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[270px_1fr]">
        {/* Streak Column (no heavy card border on desktop—clean ruled ledger) */}
        <section
          aria-labelledby="streak-heading"
          className="min-w-0 border-b border-[var(--border-rule)] pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-7"
        >
          <div className="flex items-center justify-between">
            <h2
              id="streak-heading"
              className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
            >
              <Flame
                className="h-4 w-4 text-[var(--accent-marigold)]"
                aria-hidden="true"
              />
              <span>Daily Streak</span>
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">
              Best <strong className="tabular-nums text-[var(--ink-primary)]">{streak.longest}d</strong>
            </span>
          </div>

          <p className="mt-2 font-serif text-5xl font-semibold tabular-nums text-[var(--accent-forest)]">
            {streak.current}{" "}
            <span className="ml-1 text-xl font-normal text-[var(--ink-secondary)]">
              {streak.current === 1 ? "day" : "days"}
            </span>
          </p>

          <div className="mt-5 grid grid-cols-7 gap-1.5" data-refreshing={isPendingRefresh}>
            {streak.last7Days.map((day) => {
              const title = day.completed
                ? `${day.istDate} • Studied`
                : day.beforeRegistration
                  ? `${day.istDate} • Before signup`
                  : day.isToday
                    ? `${day.istDate} • Today`
                    : `${day.istDate} • Missed`;

              return (
                <div key={day.istDate} className="flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                    {day.label}
                  </span>
                  <span
                    title={title}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      day.completed
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                        : day.beforeRegistration
                          ? "border-dashed border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 text-[var(--ink-muted)] opacity-55"
                          : day.isToday
                            ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)] ring-2 ring-[var(--accent-forest)]/25"
                            : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {day.completed ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : day.beforeRegistration ? (
                      "–"
                    ) : (
                      day.istDate.slice(8)
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            aria-expanded={showMonth}
            onClick={() => setShowMonth((v) => !v)}
            className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--accent-forest)] hover:underline"
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {showMonth ? "Hide 30-day study calendar" : "Show 30-day study calendar"}
            </span>
          </button>

          {showMonth && (
            <div className="mt-3 space-y-3 border-t border-[var(--border-rule)] pt-3 text-xs text-[var(--ink-secondary)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Last 30 days (IST):{" "}
                  <span className="tabular-nums text-[var(--accent-forest)]">
                    {streak.last30Days.filter((d) => d.completed).length} active
                  </span>
                </p>
                {streak.registrationIstDate && (
                  <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                    Joined {streak.registrationIstDate}
                  </span>
                )}
              </div>

              <div
                className="grid grid-cols-10 gap-1.5"
                role="grid"
                aria-label="30-day IST study calendar"
              >
                {streak.last30Days.map((day) => {
                  const statusLabel = day.completed
                    ? "Active"
                    : day.beforeRegistration
                      ? "Before signup"
                      : day.isToday
                        ? "Today"
                        : "Not practised";

                  return (
                    <div
                      key={day.istDate}
                      title={`${day.istDate} • ${statusLabel}`}
                      aria-label={`${day.istDate} ${statusLabel}`}
                      className={`flex aspect-square items-center justify-center rounded-md border text-[10px] font-semibold tabular-nums ${
                        day.completed
                          ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                          : day.beforeRegistration
                            ? "border-dashed border-[var(--border-rule)] bg-[var(--bg-subtle)]/40 text-[var(--ink-muted)] opacity-45"
                            : day.isToday
                              ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                              : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {day.istDate.slice(8)}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-forest)]" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[var(--accent-forest)] bg-[var(--bg-subtle)]" />
                  Today
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[var(--border-rule)] bg-[var(--bg-surface)]" />
                  Missed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[var(--border-rule)] opacity-55" />
                  Before signup
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Question of the Day Sheet */}
        <section
          aria-labelledby="qotd-heading"
          className="min-w-0 rounded-2xl border border-[var(--border-rule)] border-l-4 border-l-[var(--accent-forest)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2
                id="qotd-heading"
                className="font-serif text-xl font-semibold text-[var(--ink-primary)] sm:text-2xl"
              >
                Question of the Day
              </h2>
              {active?.question?.isSample && (
                <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                  SAMPLE
                </span>
              )}
            </div>

            <MargiSpeakingSvg
              pose={active?.submission?.isCorrect ? "celebration" : "idle"}
              isPlaying={false}
              caption="Margi watching your daily practice"
              className="hidden h-auto w-14 sm:block"
            />
          </div>

          {/* Subject tabs */}
          <div
            role="tablist"
            aria-label="Daily subjects"
            className="mt-3 flex gap-2 overflow-x-auto border-b border-[var(--border-rule)]"
          >
            {assignments.map((item) => {
              const selected = item.subject === active?.subject;
              const done = Boolean(item.submission);
              return (
                <button
                  key={item.subject}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveSubject(item.subject);
                    setError(null);
                    setReportSent(false);
                  }}
                  className={`relative inline-flex min-h-[44px] flex-none items-center gap-2 px-4 py-2 text-sm font-semibold ${
                    selected
                      ? "text-[var(--accent-forest)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{item.subject}</span>
                  {done && (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[var(--accent-forest)]"
                      aria-label="Completed"
                    />
                  )}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-[var(--accent-forest)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {active && active.available && active.question && active.assignmentId ? (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span className="font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {active.question.chapter} • {active.question.difficulty}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBookmark(active.question!.id)}
                    aria-pressed={active.question.bookmarked}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-rule)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent-forest)]"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        active.question.bookmarked
                          ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                          : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>{active.question.bookmarked ? "Saved" : "Save"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportOpen((o) => !o)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-rule)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Report</span>
                  </button>
                </div>
              </div>

              {reportOpen && (
                <form
                  onSubmit={handleReport}
                  className="mt-3 flex flex-wrap gap-2 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3"
                >
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="Describe the typo or issue…"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="min-h-[38px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-lg bg-[var(--accent-forest)] px-3.5 text-xs font-semibold text-[var(--accent-on-forest)]"
                  >
                    Send report
                  </button>
                </form>
              )}
              {reportSent && (
                <p className="mt-2 text-xs text-[var(--accent-forest)]">
                  Issue reported for review. Thank you!
                </p>
              )}

              <div className="mt-5 text-lg leading-relaxed text-[var(--ink-primary)]">
                <MathText text={active.question.stem} />
              </div>

              <fieldset className="mt-5 space-y-3">
                <legend className="sr-only">Choose an answer</legend>
                {active.question.options.map((opt, idx) => {
                  const lockedSub = active.submission;
                  const chosen =
                    selectedByAssign[active.assignmentId!] ??
                    lockedSub?.selectedOptionId;
                  const isChosen = chosen === opt.id;
                  const isCorrectOpt = lockedSub?.correctOptionId === opt.id;
                  const isWrongChosen =
                    lockedSub &&
                    lockedSub.selectedOptionId === opt.id &&
                    !lockedSub.isCorrect;

                  return (
                    <label
                      key={opt.id}
                      className={`flex min-h-[50px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 text-base transition-colors ${
                        lockedSub && isCorrectOpt
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)]"
                          : isWrongChosen
                            ? "border-[var(--error-rust)] bg-[var(--error-bg)]"
                            : isChosen
                              ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)]"
                              : "border-[var(--border-rule)] bg-[var(--bg-paper)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`daily-${active.assignmentId}`}
                        value={opt.id}
                        checked={isChosen}
                        onChange={() =>
                          setSelectedByAssign((prev) => ({
                            ...prev,
                            [active.assignmentId!]: opt.id,
                          }))
                        }
                        className="h-4 w-4 accent-[var(--accent-forest)]"
                      />
                      <span className="font-mono text-sm font-semibold text-[var(--ink-muted)]">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="flex-1 text-[var(--ink-primary)]">
                        <MathText text={opt.text} />
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {error && (
                <p
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {!active.submission ? (
                  <button
                    type="button"
                    disabled={
                      submitting || !selectedByAssign[active.assignmentId]
                    }
                    onClick={() => handleSubmit(false)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)] disabled:opacity-50"
                  >
                    {submitting ? "Checking…" : "Submit answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      submitting || !selectedByAssign[active.assignmentId]
                    }
                    onClick={() => handleSubmit(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)] disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Check unscored retry</span>
                  </button>
                )}

                {nextSubject && (
                  <button
                    type="button"
                    onClick={() => setActiveSubject(nextSubject.subject)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-rule)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                  >
                    <span>Next: {nextSubject.subject}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {active.submission && (
                <div
                  aria-live="polite"
                  className="mt-6 border-t border-[var(--border-rule)] pt-5"
                >
                  <p className="text-sm font-semibold">
                    {active.submission.isCorrect ? (
                      <span className="text-[var(--accent-forest)]">
                        Scored attempt: Correct
                      </span>
                    ) : (
                      <span className="text-[var(--error-rust)]">
                        Scored attempt: Incorrect (locked)
                      </span>
                    )}
                  </p>
                  {retryResultByAssign[active.assignmentId] && (
                    <p className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
                      Unscored retry:{" "}
                      {retryResultByAssign[active.assignmentId]!.isCorrect
                        ? "Correct"
                        : "Incorrect"}
                    </p>
                  )}
                  <div className="mt-2 text-base leading-relaxed text-[var(--ink-primary)]">
                    <MathText text={active.submission.explanation} />
                  </div>
                  <p className="mt-2 text-xs text-[var(--ink-muted)]">
                    Source: {active.question.sourceTitle} • Checked{" "}
                    {active.question.verifiedAt.slice(0, 10)}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 border-l-2 border-[var(--accent-marigold)] bg-[var(--bg-paper)] p-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              No published daily question is available for{" "}
              <strong className="text-[var(--ink-primary)]">
                {active?.subject ?? activeSubject}
              </strong>{" "}
              ({examTarget}) right now. Approved questions appear automatically
              as they pass teacher review.
            </div>
          )}
        </section>
      </div>

      {/* Asymmetrical Editorial Sections Below Today */}
      <div className="grid gap-10 border-t border-[var(--border-rule)] pt-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-8">
          {/* Recommended Next */}
          <section aria-labelledby="rec-heading">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
              Recommended next
            </p>
            {unfinishedSubject ? (
              <>
                <h3
                  id="rec-heading"
                  className="mt-1.5 font-serif text-2xl font-semibold text-[var(--ink-primary)]"
                >
                  Finish {unfinishedSubject.subject} today
                </h3>
                <p className="mt-1 text-base text-[var(--ink-secondary)]">
                  You still have an unfinished daily question for{" "}
                  {unfinishedSubject.subject}.
                </p>
              </>
            ) : weakSubject ? (
              <>
                <h3
                  id="rec-heading"
                  className="mt-1.5 font-serif text-2xl font-semibold text-[var(--ink-primary)]"
                >
                  Review {weakSubject.subject}
                </h3>
                <p className="mt-1 text-base text-[var(--ink-secondary)]">
                  Your accuracy in {weakSubject.subject} is{" "}
                  {weakSubject.correct}/{weakSubject.attempted}.
                </p>
              </>
            ) : (
              <>
                <h3
                  id="rec-heading"
                  className="mt-1.5 font-serif text-2xl font-semibold text-[var(--ink-primary)]"
                >
                  Explore timed practice &amp; lessons
                </h3>
                <p className="mt-1 text-base text-[var(--ink-secondary)]">
                  Today’s daily questions are complete. Try a chapter drill or
                  watch a topic playlist.
                </p>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <Link
                href="/tests"
                className="text-[var(--accent-forest)] hover:underline"
              >
                Open Tests →
              </Link>
              <Link
                href="/playlists"
                className="text-[var(--accent-forest)] hover:underline"
              >
                Topic Playlists →
              </Link>
              <Link
                href="/scholarships"
                className="text-[var(--accent-forest)] hover:underline"
              >
                Scholarships →
              </Link>
            </div>
          </section>

          {/* Subject Performance Ledger */}
          <section
            aria-labelledby="perf-heading"
            className="border-t border-[var(--border-rule)] pt-6"
          >
            <h3
              id="perf-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
            >
              Subject balance &amp; accuracy
            </h3>
            {performance.some((p) => p.attempted > 0) ? (
              (() => {
                const totalAttempted = performance.reduce(
                  (acc, p) => acc + p.attempted,
                  0
                );
                const balanceColor = (subj: string) => {
                  if (subj === "MATHS") return "bg-[var(--accent-forest)]";
                  if (subj === "PHYSICS") return "bg-[#3B82F6]";
                  return "bg-[var(--accent-marigold)]";
                };
                const unstarted = performance.find((p) => p.attempted === 0);

                return (
                  <div className="mt-3 space-y-4">
                    {/* Segmented Subject Balance Bar */}
                    <div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        {performance.map((p) => {
                          const share =
                            totalAttempted > 0
                              ? (p.attempted / totalAttempted) * 100
                              : 0;
                          if (share <= 0) return null;
                          return (
                            <div
                              key={p.subject}
                              title={`${p.subject}: ${Math.round(share)}% of practice`}
                              className={`${balanceColor(p.subject)} h-full transition-all`}
                              style={{ width: `${share}%` }}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[var(--ink-muted)]">
                        {performance.map((p) => {
                          const share =
                            totalAttempted > 0
                              ? Math.round((p.attempted / totalAttempted) * 100)
                              : 0;
                          return (
                            <span
                              key={p.subject}
                              className="inline-flex items-center gap-1.5 tabular-nums"
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${balanceColor(p.subject)}`}
                              />
                              <span>
                                {p.subject} {share}%
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <ul className="divide-y divide-[var(--border-rule)]">
                      {performance.map((p) => {
                        const pct =
                          p.attempted > 0
                            ? Math.round((p.correct / p.attempted) * 100)
                            : 0;
                        return (
                          <li
                            key={p.subject}
                            className="flex items-center justify-between gap-4 py-3 text-sm"
                          >
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {p.subject}
                            </span>
                            <div className="flex items-center gap-3">
                              <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--border-rule)] sm:w-28">
                                <div
                                  className="h-full bg-[var(--accent-forest)]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="w-20 text-right tabular-nums text-[var(--ink-secondary)]">
                                {p.attempted > 0
                                  ? `${p.correct}/${p.attempted} (${pct}%)`
                                  : "0/0"}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {unstarted && (
                      <p className="text-xs text-[var(--ink-muted)]">
                        Tip: Try today’s{" "}
                        <strong className="text-[var(--ink-primary)]">
                          {unstarted.subject}
                        </strong>{" "}
                        question to balance your prep.
                      </p>
                    )}
                  </div>
                );
              })()
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Submit your first daily question to see your subject balance and
                accuracy.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-8">
          {/* Recent Mistakes */}
          <section aria-labelledby="mistakes-heading">
            <h3
              id="mistakes-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
            >
              Recent mistakes
            </h3>
            {recentMistakes.length > 0 ? (
              <ul className="mt-3 divide-y divide-[var(--border-rule)]">
                {recentMistakes.map((m, idx) => (
                  <li key={idx} className="py-2.5 text-sm text-[var(--ink-primary)]">
                    <span className="font-semibold">{m.subject}</span> •{" "}
                    {m.chapter}{" "}
                    <span className="text-xs text-[var(--ink-muted)]">
                      ({m.istDate})
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                No recent mistakes recorded.
              </p>
            )}
          </section>

          <AskMargiPanel locale={locale} />
        </div>
      </div>
    </div>
  );
}
