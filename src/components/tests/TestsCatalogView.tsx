"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  FileText,
  AlertCircle,
  CheckCircle2,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Sparkles,
  Trophy,
} from "lucide-react";

export interface CatalogTestItem {
  id: string;
  externalId: string;
  title: string;
  mode: "FULL_MOCK" | "SUBJECT_TEST" | "CHAPTER_PRACTICE" | "CUSTOM_PRACTICE";
  examTarget: "AP" | "TG" | "BOTH";
  subject: "MATHS" | "PHYSICS" | "CHEMISTRY" | null;
  year: number;
  durationMinutes: number;
  totalQuestions: number;
  marksPerCorrect: number;
  negativeMarks: number;
  isExamPattern: boolean;
  isSample: boolean;
  available: boolean;
  questionsPending: boolean;
  availabilityNote: string | null;
  unitKey: string;
  unitLabel: string;
  unitOrder: number;
  lessonOrder: number;
  completedCount: number;
  bestScore: number | null;
  bestMaxScore: number | null;
}

export interface PreviousAttemptItem {
  id: string;
  testId: string;
  testTitle: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";
  score: number | null;
  maxScore: number | null;
  startedAt: string;
}

export interface ChapterWeightageItem {
  chapterId: string;
  chapter: string;
  subject: "MATHS" | "PHYSICS" | "CHEMISTRY";
  total: number;
  byYear: Record<string, number>;
}

interface TestsCatalogViewProps {
  tests: CatalogTestItem[];
  attempts: PreviousAttemptItem[];
  weightageRows?: ChapterWeightageItem[];
  weightageYears?: string[];
}

const SUBJECT_META: Record<
  "MATHS" | "PHYSICS" | "CHEMISTRY",
  { label: string; short: string; order: number }
> = {
  MATHS: { label: "Mathematics", short: "Maths", order: 1 },
  PHYSICS: { label: "Physics", short: "Physics", order: 2 },
  CHEMISTRY: { label: "Chemistry", short: "Chemistry", order: 3 },
};

const DEFAULT_EXPANDED_UNITS = new Set([
  "math-algebra",
  "phys-year-1",
  "chem-year-1",
  "math-other",
  "phys-other",
  "chem-other",
  "general",
]);

export function TestsCatalogView({
  tests,
  attempts,
  weightageRows = [],
  weightageYears = [],
}: TestsCatalogViewProps) {
  const [weightageSubject, setWeightageSubject] = useState<
    "ALL" | "MATHS" | "PHYSICS" | "CHEMISTRY"
  >("ALL");
  const [showWeightage, setShowWeightage] = useState(false);
  const [targetFilter, setTargetFilter] = useState<"ALL" | "AP" | "TG" | "BOTH">(
    "ALL"
  );
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<
    "ALL" | "MATHS" | "PHYSICS" | "CHEMISTRY"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(
    () => new Set(DEFAULT_EXPANDED_UNITS)
  );

  const normalizedQuery = deferredSearch.trim().toLowerCase();

  // Compute real chapter readiness per subject across all chapter drills
  const subjectProgress = useMemo(() => {
    const subjects: Array<"MATHS" | "PHYSICS" | "CHEMISTRY"> = [
      "MATHS",
      "PHYSICS",
      "CHEMISTRY",
    ];
    return subjects.map((subj) => {
      const items = tests.filter(
        (t) => t.mode === "CHAPTER_PRACTICE" && t.subject === subj
      );
      const completed = items.filter((t) => t.completedCount > 0).length;
      const total = items.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        subject: subj,
        label: SUBJECT_META[subj].label,
        short: SUBJECT_META[subj].short,
        completed,
        total,
        pct,
      };
    });
  }, [tests]);

  const totalChapters = subjectProgress.reduce((s, p) => s + p.total, 0);
  const totalCompletedChapters = subjectProgress.reduce(
    (s, p) => s + p.completed,
    0
  );
  const totalMocksCount = tests.filter((t) => t.mode === "FULL_MOCK").length;

  const expectedRangeByChapter = useMemo(() => {
    const shiftCount = Math.max(1, totalMocksCount);
    const map = new Map<string, string>();
    for (const r of weightageRows) {
      const avg = r.total / shiftCount;
      let label = "1–2 Qs expected in final";
      if (avg >= 3.5) label = "3–4 Qs expected in final";
      else if (avg >= 2.2) label = "2–3 Qs expected in final";
      else if (avg >= 1.3) label = "1–2 Qs expected in final";
      else if (avg >= 0.45) label = "1 Q expected in final";
      else label = "0–1 Q expected in final";
      map.set(`${r.subject}:${r.chapter.toLowerCase()}`, label);
    }
    return map;
  }, [totalMocksCount, weightageRows]);

  const filtered = useMemo(() => {
    return tests.filter((t) => {
      if (targetFilter !== "ALL" && t.examTarget !== targetFilter) return false;
      if (modeFilter !== "ALL" && t.mode !== modeFilter) return false;
      if (subjectFilter !== "ALL" && t.subject !== subjectFilter) return false;
      if (normalizedQuery) {
        const haystack = `${t.title} ${t.unitLabel} ${t.subject ?? ""}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [tests, targetFilter, modeFilter, subjectFilter, normalizedQuery]);

  const fullMocks = filtered.filter((t) => t.mode === "FULL_MOCK");
  const practiceTests = filtered.filter((t) => t.mode !== "FULL_MOCK");

  // Group practice tests by Subject -> Unit
  const groupedPractice = useMemo(() => {
    const subjectBuckets = new Map<
      string,
      {
        subjectKey: string;
        subjectLabel: string;
        subjectOrder: number;
        totalCount: number;
        completedCount: number;
        units: Map<
          string,
          {
            unitKey: string;
            unitLabel: string;
            unitOrder: number;
            items: CatalogTestItem[];
          }
        >;
      }
    >();

    for (const item of practiceTests) {
      const subjKey = item.subject ?? "OTHER";
      const subjInfo = item.subject
        ? SUBJECT_META[item.subject]
        : { label: "Mixed Practice", short: "Mixed", order: 99 };

      let subjBucket = subjectBuckets.get(subjKey);
      if (!subjBucket) {
        subjBucket = {
          subjectKey: subjKey,
          subjectLabel: subjInfo.label,
          subjectOrder: subjInfo.order,
          totalCount: 0,
          completedCount: 0,
          units: new Map(),
        };
        subjectBuckets.set(subjKey, subjBucket);
      }

      subjBucket.totalCount += 1;
      if (item.completedCount > 0) subjBucket.completedCount += 1;

      let unitBucket = subjBucket.units.get(item.unitKey);
      if (!unitBucket) {
        unitBucket = {
          unitKey: item.unitKey,
          unitLabel: item.unitLabel,
          unitOrder: item.unitOrder,
          items: [],
        };
        subjBucket.units.set(item.unitKey, unitBucket);
      }
      unitBucket.items.push(item);
    }

    return Array.from(subjectBuckets.values())
      .sort((a, b) => a.subjectOrder - b.subjectOrder)
      .map((s) => ({
        ...s,
        units: Array.from(s.units.values())
          .sort((a, b) => a.unitOrder - b.unitOrder)
          .map((u) => ({
            ...u,
            items: u.items.sort((a, b) => a.lessonOrder - b.lessonOrder),
          })),
      }));
  }, [practiceTests]);

  const allVisibleUnitKeys = useMemo(
    () => groupedPractice.flatMap((s) => s.units.map((u) => u.unitKey)),
    [groupedPractice]
  );

  const forceExpandAll = normalizedQuery.length > 0;

  const selectSubject = (subj: "ALL" | "MATHS" | "PHYSICS" | "CHEMISTRY") => {
    setSubjectFilter(subj);
    if (subj !== "ALL") {
      const keysForSubject = tests
        .filter((t) => t.subject === subj)
        .map((t) => t.unitKey);
      setExpandedUnits((prev) => {
        const next = new Set(prev);
        for (const k of keysForSubject) next.add(k);
        return next;
      });
    }
  };

  const isUnitExpanded = (unitKey: string) =>
    forceExpandAll || expandedUnits.has(unitKey);

  const toggleUnit = (unitKey: string) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitKey)) {
        next.delete(unitKey);
      } else {
        next.add(unitKey);
      }
      return next;
    });
  };

  const expandAllUnits = () => {
    setExpandedUnits(new Set(allVisibleUnitKeys));
  };

  const collapseAllUnits = () => {
    setExpandedUnits(new Set());
  };

  return (
    <div className="space-y-8">
      {/* Header + Exam Target Pills */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
            Tests &amp; Mock Papers
          </h1>
          <p className="mt-2 text-base text-[var(--ink-muted)] sm:text-lg">
            Timed EAPCET mocks and chapter-wise drills across Maths, Physics,
            and Chemistry.
          </p>
        </div>

        <div
          role="group"
          aria-label="Exam target filter"
          className="inline-flex rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] p-1 shadow-xs"
        >
          {(["ALL", "AP", "TG", "BOTH"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={targetFilter === code}
              onClick={() => setTargetFilter(code)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-all ${
                targetFilter === code
                  ? "bg-[#111315] text-white shadow-xs"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </header>

      {/* Top Bento Row: Syllabus Readiness (3-segment green bars) + 2 Spotlight Cards */}
      <section
        aria-label="Syllabus progress by subject"
        className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]"
      >
        {/* Left: Syllabus Readiness Bento Card */}
        <div className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-xs sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Syllabus Roadmap
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-5xl font-semibold tracking-tight tabular-nums text-[var(--ink-primary)] sm:text-6xl">
                  {totalChapters}
                </span>
                <span className="text-lg font-medium text-[var(--ink-muted)]">
                  chapters
                </span>
              </div>
            </div>
            <p className="text-sm font-semibold tabular-nums text-[var(--accent-forest)]">
              {totalCompletedChapters} completed
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {subjectProgress.map((sp, i) => {
              const active = subjectFilter === sp.subject;
              const barGradient =
                i === 0
                  ? "from-[#C7F984] to-[#8CE043]"
                  : i === 1
                    ? "from-[#9EEB54] to-[#65C92A]"
                    : "from-[#78D64B] to-[#46A818]";

              return (
                <button
                  key={sp.subject}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    selectSubject(
                      subjectFilter === sp.subject ? "ALL" : sp.subject
                    )
                  }
                  className={`rounded-2xl border p-3.5 text-left transition-all ${
                    active
                      ? "border-[#111315] bg-[#111315] text-white shadow-sm"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="relative h-9 overflow-hidden rounded-xl bg-[var(--bg-subtle)]">
                    <div
                      className={`h-full rounded-xl bg-gradient-to-r ${barGradient} transition-all duration-500`}
                      style={{
                        width: `${sp.completed > 0 ? Math.max(sp.pct, 18) : 16}%`,
                        opacity: sp.completed > 0 ? 1 : 0.45,
                      }}
                    />
                    <span
                      className="absolute right-2.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-white/90 shadow-xs"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        active ? "text-white" : "text-[var(--ink-primary)]"
                      }`}
                    >
                      {sp.label}
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        active ? "text-white/80" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {sp.completed} / {sp.total} chapters
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Two Spotlight Cards (Lime-Green + Charcoal) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#65C92A] via-[#4FA81D] to-[#3B8B16] p-6 text-white shadow-sm">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exam Pattern</span>
              </span>
              <p className="mt-4 text-4xl font-semibold tabular-nums">
                {totalMocksCount}
              </p>
              <h2 className="mt-1 text-base font-semibold">Full Mock Papers</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/90">
                160Q • 180 min server-timed CBT drills.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModeFilter("FULL_MOCK")}
              className="mt-5 inline-flex min-h-[38px] w-fit items-center rounded-full bg-[#111315] px-4 text-xs font-semibold text-white transition-transform hover:scale-105"
            >
              View mocks →
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#484C46] to-[#1D201D] p-6 text-white shadow-sm">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>History</span>
              </span>
              <p className="mt-4 text-4xl font-semibold tabular-nums">
                {attempts.length}
              </p>
              <h2 className="mt-1 text-base font-semibold">Saved Attempts</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/80">
                Resume active tests or review solutions.
              </p>
            </div>
            <a
              href="#attempts-heading"
              className="mt-5 inline-flex min-h-[38px] w-fit items-center rounded-full bg-white/15 px-4 text-xs font-semibold text-white hover:bg-white/25"
            >
              Jump to history ↓
            </a>
          </div>
        </div>
      </section>

      {/* Mode, Subject & Search Filters */}
      <div className="space-y-4 rounded-[26px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ALL", "All modes"],
                ["FULL_MOCK", "Full Mocks"],
                ["SUBJECT_TEST", "Subject Tests"],
                ["CHAPTER_PRACTICE", "Lesson Series"],
                ["CUSTOM_PRACTICE", "Custom Practice"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={modeFilter === mode}
                onClick={() => setModeFilter(mode)}
                className={`min-h-[40px] rounded-full border px-4 text-xs font-semibold transition-all ${
                  modeFilter === mode
                    ? "border-[#111315] bg-[#111315] text-white shadow-xs"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["ALL", "All subjects"],
                ["MATHS", "Maths"],
                ["PHYSICS", "Physics"],
                ["CHEMISTRY", "Chemistry"],
              ] as const
            ).map(([subj, label]) => (
              <button
                key={subj}
                type="button"
                aria-pressed={subjectFilter === subj}
                onClick={() => selectSubject(subj)}
                className={`min-h-[40px] rounded-full border px-4 text-xs font-semibold transition-all ${
                  subjectFilter === subj
                    ? "border-[#111315] bg-[#111315] text-white shadow-xs"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Instant chapter search */}
        <div className="relative max-w-lg">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapters (e.g. Matrices, Optics, Bonding)..."
            aria-label="Search chapters"
            className="min-h-[46px] w-full rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] py-2.5 pl-11 pr-11 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#111315] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear chapter search"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Year-by-Year Chapter Weightage Graph */}
      {weightageRows.length > 0 && (
        <section
          aria-labelledby="weightage-heading"
          className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="weightage-heading"
                className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
              >
                Year-by-Year Chapter Weightage
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Top chapters ranked by real EAPCET PYQ frequency across{" "}
                {weightageYears.join(", ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {showWeightage &&
                (["ALL", "MATHS", "PHYSICS", "CHEMISTRY"] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setWeightageSubject(sub)}
                    className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition-colors ${
                      weightageSubject === sub
                        ? "border-[#111315] bg-[#111315] text-white"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {sub === "ALL" ? "All" : SUBJECT_META[sub].short}
                  </button>
                ))}
              <button
                type="button"
                aria-expanded={showWeightage}
                onClick={() => setShowWeightage((s) => !s)}
                className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors ${
                  showWeightage
                    ? "border border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[#111315]"
                    : "bg-[#111315] text-white hover:bg-[#2e7d14]"
                }`}
              >
                {showWeightage
                  ? "Hide weightage analysis"
                  : "See year-by-year weightage analysis →"}
              </button>
            </div>
          </div>

          {showWeightage && (() => {
            const topRows = weightageRows
              .filter(
                (r) =>
                  weightageSubject === "ALL" || r.subject === weightageSubject
              )
              .slice(0, 12);
            const maxYearCount = Math.max(
              1,
              ...topRows.flatMap((r) =>
                weightageYears.map((yr) => r.byYear[yr] ?? 0)
              )
            );
            const sortedYears = [...weightageYears].sort();
            const yearColors = [
              "bg-[#65C92A]",
              "bg-[#111315]",
              "bg-[#2e7d14]",
              "bg-[#9BE75B]",
            ];
            return (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    {sortedYears.map((yr, idx) => (
                      <span
                        key={yr}
                        className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-secondary)]"
                      >
                        <span
                          className={`h-3 w-3 rounded-sm ${yearColors[idx % yearColors.length]}`}
                          aria-hidden="true"
                        />
                        {yr} PYQs
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    Click any chapter&apos;s Practice button to jump straight to its drill
                  </span>
                </div>

                <div className="space-y-3">
                  {topRows.map((row) => {
                    const prevYr = sortedYears.length >= 2 ? sortedYears[sortedYears.length - 2] : null;
                    const currYr = sortedYears.length >= 2 ? sortedYears[sortedYears.length - 1] : null;
                    const delta =
                      prevYr && currYr
                        ? (row.byYear[currYr] ?? 0) - (row.byYear[prevYr] ?? 0)
                        : null;

                    return (
                      <div
                        key={`${row.subject}:${row.chapterId}`}
                        className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3 sm:px-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                            <span className="shrink-0 rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[10px] font-bold text-[#2E740E]">
                              {SUBJECT_META[row.subject].short}
                            </span>
                            <span className="truncate">{row.chapter}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            {delta !== null && delta !== 0 && (
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                                  delta > 0
                                    ? "bg-[#EDFBE2] text-[#2E740E]"
                                    : "bg-[#fffbeb] text-[#92400e]"
                                }`}
                              >
                                {delta > 0 ? `↑ +${delta}` : `↓ ${delta}`}
                              </span>
                            )}
                            <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                              {row.total} Qs
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setModeFilter("CHAPTER_PRACTICE");
                                setSubjectFilter(row.subject);
                                setSearchQuery(row.chapter);
                              }}
                              className="rounded-full bg-[#111315] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#2e7d14]"
                            >
                              Practice →
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-1.5">
                          {sortedYears.map((yr, idx) => {
                            const cnt = row.byYear[yr] ?? 0;
                            const pct = Math.max(cnt > 0 ? 4 : 0, (cnt / maxYearCount) * 100);
                            return (
                              <div
                                key={yr}
                                className="grid grid-cols-[44px_1fr_36px] items-center gap-2 text-[11px]"
                              >
                                <span className="font-mono font-semibold text-[var(--ink-muted)]">
                                  {yr}
                                </span>
                                <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-surface)] ring-1 ring-[var(--border-rule)]">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={`h-full rounded-full transition-all duration-500 ${yearColors[idx % yearColors.length]}`}
                                  />
                                </div>
                                <span className="text-right font-mono font-semibold tabular-nums text-[var(--ink-secondary)]">
                                  {cnt}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Full Mocks Section */}
      <section aria-labelledby="mocks-heading" className="space-y-4">
        <h2
          id="mocks-heading"
          className="font-serif text-2xl font-semibold text-[var(--ink-primary)]"
        >
          Exam-Pattern Full Mocks
        </h2>
        {fullMocks.length === 0 ? (
          <p className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
            No full mocks match the current filter.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {fullMocks.map((t, idx) => (
              <div
                key={t.id}
                className="flex flex-col justify-between gap-4 rounded-[26px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
                      Mock Test #{idx + 1}
                    </span>
                    {t.isExamPattern && (
                      <span className="rounded-full bg-[#111315] px-3 py-1 text-xs font-semibold text-white">
                        Exam Pattern
                      </span>
                    )}
                    {t.isSample && (
                      <span className="rounded-full bg-[var(--accent-marigold)] px-3 py-1 text-xs font-bold text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-[var(--ink-primary)]">
                    Mock Test {idx + 1}
                  </h3>
                  <p className="mt-2 flex items-center gap-4 text-sm text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      {t.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      {t.totalQuestions} questions
                    </span>
                  </p>
                  {!t.available && t.availabilityNote && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--error-rust)]">
                      <AlertCircle
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.availabilityNote}</span>
                    </p>
                  )}
                </div>

                <div>
                  {t.available ? (
                    <Link
                      href={`/tests/${t.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#111315] px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    >
                      Open briefing →
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-[40px] items-center rounded-full border border-[var(--border-rule)] px-4 text-xs font-medium text-[var(--ink-muted)]">
                      Unavailable
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-[#d97706]/30 bg-[#fffbeb]/80 p-4 text-xs leading-relaxed text-[#92400e]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Caution:</strong> Expected question counts per chapter are
            estimates derived from previous year TS/AP EAPCET shift papers and
            may vary in the final exam. Prepare all syllabus chapters thoroughly.
          </p>
        </div>
      </section>

      {/* Syllabus Roadmap: Subject & Chapter Practice */}
      <section aria-labelledby="practice-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="practice-heading"
              className="font-serif text-2xl font-semibold text-[var(--ink-primary)]"
            >
              Syllabus Roadmap &amp; Chapter Practice
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Organized by official TS &amp; AP EAPCET units. Select a unit to
              expand its chapter drills.
            </p>
          </div>

          {!forceExpandAll && allVisibleUnitKeys.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAllUnits}
                className="min-h-[38px] rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAllUnits}
                className="min-h-[38px] rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]"
              >
                Collapse all
              </button>
            </div>
          )}
        </div>

        {groupedPractice.length === 0 ? (
          <p className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
            No chapters match your current filter. Try clearing the search or
            switching subjects.
          </p>
        ) : (
          <div className="space-y-8">
            {groupedPractice.map((subjGroup) => (
              <div key={subjGroup.subjectKey} className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--accent-forest)]">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
                      {subjGroup.subjectLabel}
                    </h3>
                  </div>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold tabular-nums text-[var(--accent-forest)]">
                    {subjGroup.completedCount} / {subjGroup.totalCount} completed
                  </span>
                </div>

                <div className="space-y-3">
                  {subjGroup.units.map((unit) => {
                    const expanded = isUnitExpanded(unit.unitKey);
                    const unitCompleted = unit.items.filter(
                      (i) => i.completedCount > 0
                    ).length;

                    return (
                      <div
                        key={unit.unitKey}
                        className="overflow-hidden rounded-[26px] border border-[var(--border-rule)] bg-[var(--bg-surface)] shadow-xs"
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`unit-panel-${unit.unitKey}`}
                          onClick={() => toggleUnit(unit.unitKey)}
                          className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-paper)]"
                        >
                          <div className="flex items-center gap-3">
                            {expanded ? (
                              <ChevronDown
                                className="h-4 w-4 shrink-0 text-[#111315]"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-base font-semibold text-[var(--ink-primary)]">
                              {unit.unitLabel}
                            </span>
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold tabular-nums text-[var(--accent-forest)]">
                            {unitCompleted > 0
                              ? `${unitCompleted}/${unit.items.length} done`
                              : `${unit.items.length} chapters`}
                          </span>
                        </button>

                        {expanded && (
                          <div
                            id={`unit-panel-${unit.unitKey}`}
                            className="grid grid-cols-1 gap-3.5 border-t border-[var(--border-rule)] bg-[var(--bg-paper)] p-4 sm:grid-cols-2 sm:p-5 [content-visibility:auto]"
                          >
                            {unit.items.map((t) => {
                              const chapterNum =
                                t.lessonOrder < 100
                                  ? String(t.lessonOrder).padStart(2, "0")
                                  : null;

                              return (
                                <div
                                  key={t.id}
                                  className="flex flex-col justify-between rounded-[22px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 transition-all hover:border-[#111315]"
                                >
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
                                        {chapterNum && (
                                          <span className="rounded-full bg-[#111315] px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-white">
                                            CH {chapterNum}
                                          </span>
                                        )}
                                        <span>
                                          {t.subject ?? t.mode.replace("_", " ")}
                                        </span>
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        {t.completedCount > 0 && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-forest)]">
                                            <CheckCircle2
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                            {t.bestScore !== null
                                              ? `Best ${t.bestScore}/${t.bestMaxScore ?? t.totalQuestions}`
                                              : "Completed"}
                                          </span>
                                        )}
                                        {t.isSample && (
                                          <span className="rounded-full bg-[var(--accent-marigold)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                                            SAMPLE
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <h4 className="mt-3 break-words text-lg font-semibold text-[var(--ink-primary)]">
                                      {t.title}
                                    </h4>
                                    <p className="mt-1.5 text-xs font-medium tabular-nums text-[var(--ink-muted)]">
                                      {t.totalQuestions}Q • {t.durationMinutes}{" "}
                                      min • +{t.marksPerCorrect}/-
                                      {t.negativeMarks}
                                    </p>
                                    {t.subject && (
                                      <p className="mt-2 inline-flex items-center rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#2E740E]">
                                        {expectedRangeByChapter.get(
                                          `${t.subject}:${t.title.toLowerCase()}`
                                        ) ?? "1–2 Qs expected in final"}
                                      </p>
                                    )}
                                  </div>

                                  <div className="mt-4">
                                    {t.available ? (
                                      <Link
                                        href={`/tests/${t.id}`}
                                        className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#111315] px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                                      >
                                        View instructions →
                                      </Link>
                                    ) : t.questionsPending ? (
                                      <span className="inline-flex items-center rounded-full border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-forest)]">
                                        {t.availabilityNote ??
                                          "Questions coming soon."}
                                      </span>
                                    ) : (
                                      <p className="text-xs text-[var(--error-rust)]">
                                        {t.availabilityNote ??
                                          "Insufficient verified questions."}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-[#d97706]/30 bg-[#fffbeb]/80 p-4 text-xs leading-relaxed text-[#92400e]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Caution:</strong> Expected question counts per chapter are
            estimates derived from previous year TS/AP EAPCET shift papers and
            may vary in the final exam. Prepare all syllabus chapters thoroughly.
          </p>
        </div>
      </section>

      {/* Previous Attempts */}
      <section aria-labelledby="attempts-heading" className="space-y-4">
        <h2
          id="attempts-heading"
          className="font-serif text-2xl font-semibold text-[var(--ink-primary)]"
        >
          Previous Attempts
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-secondary)]">
            You haven’t started a timed test yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {attempts.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 text-sm shadow-xs"
              >
                <div>
                  <p className="text-base font-semibold text-[var(--ink-primary)]">
                    {a.testTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {a.startedAt.slice(0, 16).replace("T", " ")} UTC •{" "}
                    {a.status}
                  </p>
                </div>
                {a.status === "IN_PROGRESS" ? (
                  <Link
                    href={`/attempts/${a.id}`}
                    className="inline-flex min-h-[42px] items-center rounded-full bg-[#111315] px-5 text-xs font-semibold text-white"
                  >
                    Resume attempt
                  </Link>
                ) : (
                  <Link
                    href={`/attempts/${a.id}/result`}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--border-strong)] px-5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
                  >
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--accent-forest)]"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      Score: {a.score ?? 0}/{a.maxScore ?? 0}
                    </span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
