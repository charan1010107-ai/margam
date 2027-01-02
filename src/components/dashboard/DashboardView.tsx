"use client";

import { useMemo, useState, useTransition } from "react";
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
  Sparkles,
  BookOpen,
  Target,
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
  const [bottomTab, setBottomTab] = useState<"focus" | "mistakes">("focus");

  const active =
    assignments.find((a) => a.subject === activeSubject) ?? assignments[0];

  const availableCount = assignments.filter((a) => a.available).length;
  const solvedCount = assignments.filter((a) => Boolean(a.submission)).length;

  const { totalCorrect, totalAttempted, overallAccuracy } = useMemo(() => {
    const attempted = performance.reduce((sum, p) => sum + p.attempted, 0);
    const correct = performance.reduce((sum, p) => sum + p.correct, 0);
    const pct = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;
    return {
      totalCorrect: correct,
      totalAttempted: attempted,
      overallAccuracy: pct,
    };
  }, [performance]);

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

  // Smooth SVG sparkline points from last 7 IST days
  const sparkPoints = useMemo(() => {
    const pts = streak.last7Days.map((d, idx) => {
      const x = 14 + idx * 34;
      const y = d.completed ? 16 : 44;
      return { x, y, completed: d.completed, label: d.label };
    });
    const pathD = pts
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = pts[i - 1]!;
        const cx = (prev.x + p.x) / 2;
        return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
      })
      .join(" ");
    return { pts, pathD };
  }, [streak.last7Days]);

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_360px]">
      {/* LEFT & CENTER BENTO CANVAS */}
      <div className="min-w-0 space-y-7">
        {/* Greeting + Exam Target Pill */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              {nickname ? `Today’s notebook, ${nickname}` : "Today’s notebook"}
            </h1>
            <p className="mt-2 text-base text-[var(--ink-muted)] sm:text-lg">
              Here’s how your {examTarget} EAPCET prep is moving on{" "}
              <span className="tabular-nums font-medium text-[var(--ink-secondary)]">
                {istDate}
              </span>{" "}
              (IST).
            </p>
          </div>

          <div
            role="group"
            aria-label="Exam target"
            className="inline-flex rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] p-1 shadow-xs"
          >
            {(["AP", "TG", "BOTH"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={examTarget === code}
                onClick={() => handleExamChange(code)}
                className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-all ${
                  examTarget === code
                    ? "bg-[var(--ink-primary)] text-[var(--bg-surface)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </header>

        {/* TOP BENTO ROW: Big Accuracy + Segmented Subject Bars | 2 Mini KPI Cards + Queue */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
          {/* Left: Big Editorial Metric + 3-Segment Subject Balance Bars */}
          <section
            aria-labelledby="perf-heading"
            className="min-w-0 rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs motion-safe:transition-shadow motion-safe:duration-200 hover:shadow-md"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2
                  id="perf-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Subject balance &amp; accuracy
                </h2>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="font-sans text-4xl font-semibold tracking-tight tabular-nums text-[var(--ink-primary)] sm:text-5xl">
                    {overallAccuracy}
                  </span>
                  <span className="text-2xl font-medium text-[var(--ink-muted)]">
                    %
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-sm font-semibold text-[var(--accent-forest)] tabular-nums">
                  {totalAttempted > 0
                    ? `${totalCorrect} of ${totalAttempted} correct`
                    : `${solvedCount}/${availableCount} solved today`}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Updated live (IST)
                </p>
              </div>
            </div>

            {/* 3-Segment Gradient Pill Bars (Maths, Physics, Chemistry) */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              {performance.map((p, i) => {
                const pct =
                  p.attempted > 0
                    ? Math.round((p.correct / p.attempted) * 100)
                    : 0;
                const barGradient =
                  i === 0
                    ? "from-[#C7F984] to-[#8CE043]"
                    : i === 1
                      ? "from-[#9EEB54] to-[#65C92A]"
                      : "from-[#78D64B] to-[#46A818]";

                return (
                  <div key={p.subject} className="min-w-0 space-y-2.5">
                    <div className="relative h-11 overflow-hidden rounded-2xl bg-[var(--bg-subtle)] ring-1 ring-inset ring-[var(--border-rule)]">
                      <div
                        className={`relative h-full rounded-2xl bg-gradient-to-r ${barGradient} transition-[width] duration-500`}
                        style={{
                          width: `${p.attempted > 0 ? Math.max(pct, 22) : 14}%`,
                          opacity: p.attempted > 0 ? 1 : 0.35,
                        }}
                      >
                        <span
                          className="absolute right-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white/95 shadow-xs"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="truncate font-semibold text-[var(--ink-primary)]">
                        {p.subject}
                      </span>
                      <span className="shrink-0 tabular-nums text-[var(--ink-muted)]">
                        {p.attempted > 0
                          ? `${p.correct}/${p.attempted} (${pct}%)`
                          : "0/0"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {performance.some((p) => p.attempted === 0) && (
              <p className="mt-5 text-sm text-[var(--ink-muted)]">
                Submit a daily question in each subject to balance your EAPCET
                score.
              </p>
            )}
          </section>

          {/* Right: 2 Mini KPI Cards + Today's Subject Queue */}
          <div className="min-w-0 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Mini KPI 1: Daily Streak */}
              <div
                className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs motion-safe:transition-all motion-safe:duration-200 hover:-translate-y-0.5 hover:shadow-md"
                data-refreshing={isPendingRefresh}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--accent-forest)]">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium tabular-nums text-[var(--ink-muted)]">
                    Best {streak.longest}d
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--ink-muted)]">
                  Daily Streak
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p className="text-4xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {streak.current}{" "}
                    <span className="text-sm font-normal text-[var(--ink-muted)]">
                      {streak.current === 1 ? "day" : "days"}
                    </span>
                  </p>
                  {/* 7-day micro dots */}
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {streak.last7Days.map((d) => (
                      <span
                        key={d.istDate}
                        className={`h-1.5 w-1.5 rounded-full ${
                          d.completed
                            ? "bg-[var(--accent-forest)]"
                            : d.isToday
                              ? "bg-[var(--accent-marigold)]"
                              : "bg-[var(--border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Mini KPI 2: Today's Goal */}
              <div className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs motion-safe:transition-all motion-safe:duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--accent-forest)]">
                    <Target className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    IST Today
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--ink-muted)]">
                  Daily Goal
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p className="text-4xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {solvedCount}
                    <span className="text-base font-normal text-[var(--ink-muted)]">
                      /{availableCount}
                    </span>
                  </p>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {assignments.map((a) => (
                      <span
                        key={a.subject}
                        className={`h-1.5 w-1.5 rounded-full ${
                          a.submission
                            ? "bg-[var(--accent-forest)]"
                            : a.available
                              ? "bg-[var(--border-strong)]"
                              : "bg-[var(--border-rule)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Subject Queue Card (like 4-row feed in reference) */}
            <div className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 shadow-xs">
              <div className="space-y-2.5">
                {assignments.map((a) => {
                  const isCurrent = a.subject === active?.subject;
                  const statusLabel = a.submission
                    ? a.submission.isCorrect
                      ? "Correct"
                      : "Reviewed"
                    : a.available
                      ? "Ready"
                      : "Pending";
                  return (
                    <button
                      key={a.subject}
                      type="button"
                      onClick={() => setActiveSubject(a.subject)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-colors ${
                        isCurrent
                          ? "bg-[var(--bg-subtle)] ring-1 ring-[#6AD23A]/60"
                          : "hover:bg-[var(--bg-paper)]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            a.submission
                              ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                              : "bg-[var(--ink-primary)] text-[var(--bg-surface)]"
                          }`}
                        >
                          {a.submission ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            a.subject.slice(0, 1)
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                            {a.subject}
                          </p>
                          <p className="truncate text-[11px] text-[var(--ink-muted)]">
                            {a.question?.chapter ?? "Daily practice"}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          a.submission
                            ? "bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                            : a.available
                              ? "bg-[var(--ink-primary)] text-[var(--bg-surface)]"
                              : "bg-[var(--bg-paper)] text-[var(--ink-muted)]"
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM BENTO ROW: 2 Spotlight Cards (Blue Gradient + Charcoal) + 30-Day Activity & Calendar */}
        <div className="space-y-4">
          {/* Pill filter bar like "Needs you | AI handling | Resolved today" */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 border-b border-[var(--border-rule)] pb-1">
              <button
                type="button"
                onClick={() => setBottomTab("focus")}
                className={`inline-flex items-center gap-2 pb-2 text-sm font-semibold transition-colors ${
                  bottomTab === "focus"
                    ? "border-b-2 border-[var(--ink-primary)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span>Study focus</span>
                <span className="rounded-full bg-[var(--accent-forest)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-on-forest)] tabular-nums">
                  {Math.max(availableCount - solvedCount, 0)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBottomTab("mistakes")}
                className={`inline-flex items-center gap-2 pb-2 text-sm font-semibold transition-colors ${
                  bottomTab === "mistakes"
                    ? "border-b-2 border-[var(--ink-primary)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span>Recent mistakes</span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {recentMistakes.length}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.2fr_1fr]">
            {/* Left: Two Spotlight Bento Cards (Blue Gradient + Deep Slate) */}
            {bottomTab === "focus" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Lime-Green Gradient Hero Card */}
                <div className="flex min-h-[220px] flex-col justify-between rounded-[24px] bg-gradient-to-br from-[#65C92A] via-[#4FA81D] to-[#3B8B16] p-5 text-white shadow-sm motion-safe:transition-all motion-safe:duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold whitespace-nowrap">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Next step</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-xs font-medium text-white/85 tabular-nums">
                        {istDate}
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-semibold leading-snug">
                      {unfinishedSubject
                        ? `Solve ${unfinishedSubject.subject} today`
                        : weakSubject
                          ? `Review ${weakSubject.subject}`
                          : "Daily goal complete"}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/90">
                      {unfinishedSubject
                        ? "Keep your IST streak active with one focused problem."
                        : "Great consistency — jump into a timed chapter drill next."}
                    </p>
                  </div>

                  <div className="mt-6">
                    {/* Decorative activity equalizer bars */}
                    <div
                      className="mb-4 flex h-8 items-end gap-1.5"
                      aria-hidden="true"
                    >
                      {streak.last7Days.map((d, idx) => (
                        <span
                          key={d.istDate}
                          className="flex-1 rounded-full bg-white/75"
                          style={{
                            height: d.completed
                              ? "100%"
                              : `${28 + ((idx * 17) % 40)}%`,
                            opacity: d.completed ? 0.95 : 0.35,
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Streak: {streak.current}d</span>
                      {unfinishedSubject ? (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSubject(unfinishedSubject.subject)
                          }
                          className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#23630E] transition-transform hover:scale-105"
                        >
                          Open →
                        </button>
                      ) : (
                        <Link
                          href="/tests"
                          className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#23630E]"
                        >
                          Tests →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Charcoal-Olive Card: 90-Chapter EAPCET Roadmap */}
                <div className="flex min-h-[220px] flex-col justify-between rounded-[24px] bg-gradient-to-br from-[#484C46] to-[#1D201D] p-5 text-white shadow-sm motion-safe:transition-all motion-safe:duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Syllabus</span>
                      </span>
                      <span className="text-xs text-white/75">AP &amp; TG</span>
                    </div>
                    <h3 className="mt-4 text-xl font-semibold leading-snug">
                      90 EAPCET Chapters
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/80">
                      Browse Maths, Physics &amp; Chemistry units in the
                      Syllabus Roadmap.
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <span className="text-white/80 tabular-nums">
                      34M • 30P • 26C
                    </span>
                    <Link
                      href="/tests"
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 font-semibold text-white hover:bg-white/25"
                    >
                      <span>Explore</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              /* Recent Mistakes View */
              <div className="rounded-[26px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Recent mistakes
                </h3>
                {recentMistakes.length > 0 ? (
                  <ul className="mt-3 divide-y divide-[var(--border-rule)]">
                    {recentMistakes.map((m, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm text-[var(--ink-primary)]"
                      >
                        <span className="truncate">
                          <strong className="font-semibold">{m.subject}</strong>{" "}
                          • {m.chapter}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-[var(--ink-muted)]">
                          {m.istDate}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                    No recent mistakes recorded — keep it up!
                  </p>
                )}
              </div>
            )}

            {/* Right: 7-Day Activity Sparkline + Expandable 30-Day IST Calendar */}
            <section
              aria-labelledby="streak-heading"
              className="min-w-0 rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs motion-safe:transition-shadow motion-safe:duration-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="streak-heading"
                  className="text-sm font-semibold text-[var(--ink-primary)]"
                >
                  Study Calendar
                </h2>
                <button
                  type="button"
                  aria-expanded={showMonth}
                  onClick={() => setShowMonth((v) => !v)}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 text-xs font-semibold text-[var(--accent-forest)] hover:border-[var(--accent-forest)]"
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {showMonth
                      ? "Hide 30-day study calendar"
                      : "Show 30-day study calendar"}
                  </span>
                </button>
              </div>

              {/* 7-Day IST Strip */}
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {streak.last7Days.map((day) => {
                  const title = day.completed
                    ? `${day.istDate} • Studied`
                    : day.beforeRegistration
                      ? `${day.istDate} • Before signup`
                      : day.isToday
                        ? `${day.istDate} • Today`
                        : `${day.istDate} • Missed`;

                  return (
                    <div
                      key={day.istDate}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-[10px] font-semibold text-[var(--ink-muted)]">
                        {day.label}
                      </span>
                      <span
                        title={title}
                        className={`flex h-8 w-8 items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                          day.completed
                            ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                            : day.beforeRegistration
                              ? "border-dashed border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 text-[var(--ink-muted)] opacity-55"
                              : day.isToday
                                ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)] ring-2 ring-[var(--accent-forest)]/25"
                                : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-muted)]"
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

              {/* Smooth SVG Activity Sparkline when collapsed */}
              {!showMonth && (
                <div className="mt-4 border-t border-[var(--border-rule)] pt-3">
                  <svg
                    viewBox="0 0 232 60"
                    className="h-14 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <line
                      x1="8"
                      y1="44"
                      x2="224"
                      y2="44"
                      stroke="var(--border-rule)"
                      strokeDasharray="3 3"
                    />
                    <path
                      d={sparkPoints.pathD}
                      fill="none"
                      stroke="var(--accent-forest)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {sparkPoints.pts.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r={pt.completed ? 4 : 2.5}
                        fill={
                          pt.completed
                            ? "var(--accent-forest)"
                            : "var(--bg-surface)"
                        }
                        stroke="var(--accent-forest)"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                </div>
              )}

              {/* Expandable 30-Day IST Heatmap Calendar */}
              {showMonth && (
                <div className="mt-4 space-y-3 border-t border-[var(--border-rule)] pt-3 text-xs text-[var(--ink-secondary)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[var(--ink-primary)]">
                      Last 30 days (IST):{" "}
                      <span className="tabular-nums text-[var(--accent-forest)]">
                        {streak.last30Days.filter((d) => d.completed).length}{" "}
                        active
                      </span>
                    </p>
                    {streak.registrationIstDate && (
                      <span className="text-[11px] tabular-nums text-[var(--ink-muted)]">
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
          </div>
        </div>
      </div>

      {/* RIGHT-HAND TALL SPOTLIGHT RAIL: Question of the Day + Ask Margi */}
      <aside
        aria-labelledby="qotd-heading"
        className="min-w-0 overflow-hidden rounded-[24px] border border-[var(--border-rule)] bg-gradient-to-b from-[#65C92A] via-[#4FA81D] to-[#3B8B16] shadow-sm xl:sticky xl:top-6"
      >
        {/* Top Lime-Green Gradient Header */}
        <div className="p-5 text-white sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2
                id="qotd-heading"
                className="font-serif text-2xl font-semibold text-white"
              >
                Question of the Day
              </h2>
              {active?.question?.isSample && (
                <span className="rounded-full bg-[var(--accent-marigold)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                  SAMPLE
                </span>
              )}
            </div>

            <div className="rounded-2xl bg-white/15 p-2 ring-1 ring-white/25">
              <MargiSpeakingSvg
                pose={active?.submission?.isCorrect ? "celebration" : "idle"}
                isPlaying={false}
                caption="Margi"
                className="h-12 w-12"
              />
            </div>
          </div>

          {/* Subject pill tabs inside the green header */}
          <div
            role="tablist"
            aria-label="Daily subjects"
            className="mt-5 flex flex-wrap gap-2"
          >
            {assignments.map((a) => {
              const selected = a.subject === active?.subject;
              return (
                <button
                  key={a.subject}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveSubject(a.subject)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all ${
                    selected
                      ? "bg-[#111315] text-white shadow-xs"
                      : "bg-white/20 text-white hover:bg-white/30"
                  }`}
                >
                  <span>{a.subject}</span>
                  {a.submission && (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inner Crisp White Sheet for High-Contrast Math & Options */}
        <div className="rounded-t-[24px] bg-[var(--bg-surface)] p-5 sm:p-6">
          {active?.available && active.question ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {active.question.chapter} • {active.question.difficulty}
                  </span>
                  {active.question.sourceTitle && (
                    <span className="inline-flex items-center rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E740E] ring-1 ring-[#3B8B16]/20">
                      {active.question.sourceTitle}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={active.question.bookmarked}
                    onClick={() => handleBookmark(active.question!.id)}
                    aria-label={
                      active.question.bookmarked
                        ? "Remove bookmark"
                        : "Bookmark question"
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-rule)] text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        active.question.bookmarked
                          ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                          : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportOpen((v) => !v);
                      setReportSent(false);
                    }}
                    aria-label="Report issue"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-rule)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {reportOpen && (
                <form
                  onSubmit={handleReport}
                  className="mt-3 flex flex-wrap gap-2 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3"
                >
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Describe typo or wrong key…"
                    aria-label="Report reason"
                    className="min-h-[38px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-xl bg-[var(--accent-forest)] px-3.5 text-xs font-semibold text-[var(--accent-on-forest)]"
                  >
                    Send
                  </button>
                </form>
              )}
              {reportSent && (
                <p className="mt-2 text-xs text-[var(--accent-forest)]">
                  Issue reported for review. Thank you!
                </p>
              )}

              <div className="mt-3 text-base leading-relaxed text-[var(--ink-primary)] sm:text-[17px]">
                <MathText text={active.question.stem} />
              </div>

              <fieldset className="mt-4 space-y-2">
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
                      className={`flex min-h-[42px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-sm transition-all ${
                        lockedSub && isCorrectOpt
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)]"
                          : isWrongChosen
                            ? "border-[var(--error-rust)] bg-[var(--error-bg)]"
                            : isChosen
                              ? "border-[#111315] bg-[#111315] text-white"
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
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isChosen && !lockedSub
                            ? "text-white/75"
                            : "text-[var(--ink-muted)]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span
                        className={`flex-1 ${
                          isChosen && !lockedSub
                            ? "text-white"
                            : "text-[var(--ink-primary)]"
                        }`}
                      >
                        <MathText text={opt.text} />
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {error && (
                <p
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-xs text-[var(--error-rust)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {!active.submission ? (
                  <button
                    type="button"
                    disabled={
                      submitting ||
                      !active.assignmentId ||
                      !selectedByAssign[active.assignmentId]
                    }
                    onClick={() => handleSubmit(false)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-[var(--ink-primary)] px-5 py-2 text-sm font-semibold text-[var(--bg-surface)] transition-opacity hover:opacity-90 disabled:opacity-45"
                  >
                    {submitting ? "Checking…" : "Submit answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      submitting ||
                      !active.assignmentId ||
                      !selectedByAssign[active.assignmentId]
                    }
                    onClick={() => handleSubmit(true)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-45"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Check unscored retry</span>
                  </button>
                )}

                {nextSubject && (
                  <button
                    type="button"
                    onClick={() => setActiveSubject(nextSubject.subject)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-rule)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                  >
                    <span>Next: {nextSubject.subject}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {active.submission && (
                <div
                  aria-live="polite"
                  className="mt-5 border-t border-[var(--border-rule)] pt-4"
                >
                  <p className="text-xs font-semibold">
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
                  {active.assignmentId && retryResultByAssign[active.assignmentId] && (
                    <p className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
                      Unscored retry:{" "}
                      {retryResultByAssign[active.assignmentId]!.isCorrect
                        ? "Correct"
                        : "Incorrect"}
                    </p>
                  )}
                  {!active.submission.isCorrect && (() => {
                    const correctIdx = active.question.options.findIndex(
                      (o) => o.id === active.submission?.correctOptionId
                    );
                    const correctOpt =
                      correctIdx >= 0 ? active.question.options[correctIdx] : null;
                    if (!correctOpt) return null;
                    return (
                      <div className="mt-2.5 rounded-xl border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3.5 py-2.5 text-sm text-[#111315]">
                        <span className="font-semibold text-[#2E740E]">
                          Correct answer: {String.fromCharCode(65 + correctIdx)}.{" "}
                        </span>
                        <MathText text={correctOpt.text} />
                      </div>
                    );
                  })()}
                  <div className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                    <MathText text={active.submission.explanation} />
                  </div>
                  <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                    Source: {active.question.sourceTitle} • Checked{" "}
                    {active.question.verifiedAt.slice(0, 10)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleBookmark(active.question!.id)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                        active.question.bookmarked
                          ? "border-[#111315] bg-[#111315] text-white"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[#111315]"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          active.question.bookmarked ? "fill-white text-white" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {active.question.bookmarked
                          ? "Saved to Flashcards"
                          : "Save to Flashcards"}
                      </span>
                    </button>
                    {active.question.bookmarked && (
                      <Link
                        href="/flashcards"
                        className="text-xs font-semibold text-[#2E740E] hover:underline"
                      >
                        Open Flashcards →
                      </Link>
                    )}
                    <Link
                      href={`/playlists?subject=${encodeURIComponent(active.subject)}&chapter=${encodeURIComponent(active.question.chapter)}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3 text-xs font-semibold text-[#2E740E] hover:bg-[#EDFBE2]"
                    >
                      <span>Watch chapter video →</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border-l-2 border-[var(--accent-marigold)] bg-[var(--bg-paper)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
              No published daily question is available for{" "}
              <strong className="text-[var(--ink-primary)]">
                {active?.subject ?? activeSubject}
              </strong>{" "}
              ({examTarget}) yet.
            </div>
          )}

          {/* Ask Margi Coach Draft Box at bottom of spotlight rail */}
          <div className="mt-6 border-t border-[var(--border-rule)] pt-5">
            <AskMargiPanel
              locale={locale}
              questionId={active?.question?.id}
              selectedOptionId={
                active?.assignmentId
                  ? (selectedByAssign[active.assignmentId] ??
                    active.submission?.selectedOptionId)
                  : undefined
              }
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
