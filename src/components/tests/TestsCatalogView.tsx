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

interface TestsCatalogViewProps {
  tests: CatalogTestItem[];
  attempts: PreviousAttemptItem[];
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

export function TestsCatalogView({ tests, attempts }: TestsCatalogViewProps) {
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
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span
              className="h-[2px] w-5 bg-[var(--pencil-line)]"
              aria-hidden="true"
            />
            <span>Timed Testing &amp; Syllabus Roadmap</span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            Tests &amp; Mock Papers
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "AP", "TG", "BOTH"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={targetFilter === code}
              onClick={() => setTargetFilter(code)}
              className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                targetFilter === code
                  ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </header>

      {/* Subject Readiness Strip */}
      <section aria-label="Syllabus progress by subject" className="grid gap-3 sm:grid-cols-3">
        {subjectProgress.map((sp) => {
          const active = subjectFilter === sp.subject;
          return (
            <button
              key={sp.subject}
              type="button"
              aria-pressed={active}
              onClick={() =>
                selectSubject(subjectFilter === sp.subject ? "ALL" : sp.subject)
              }
              className={`rounded-2xl border p-4 text-left transition-all ${
                active
                  ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] shadow-sm"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                  {sp.label}
                </span>
                <span className="text-xs font-semibold tabular-nums text-[var(--ink-secondary)]">
                  {sp.completed} / {sp.total} chapters
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-forest)] transition-all"
                  style={{ width: `${sp.pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </section>

      {/* Mode, Subject & Search Filters */}
      <div className="space-y-3">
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
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                  modeFilter === mode
                    ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                    : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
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
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                  subjectFilter === subj
                    ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                    : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Instant chapter search */}
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapters (e.g. Matrices, Optics, Bonding)..."
            aria-label="Search chapters"
            className="min-h-[42px] w-full rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] py-2 pl-10 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-forest)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear chapter search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Full Mocks Section */}
      <section aria-labelledby="mocks-heading" className="space-y-4">
        <h2
          id="mocks-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Exam-Pattern Full Mocks
        </h2>
        {fullMocks.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            No full mocks match the current filter.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
            {fullMocks.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
                      {t.examTarget} • {t.year}
                    </span>
                    {t.isExamPattern && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-forest)]">
                        Exam Pattern
                      </span>
                    )}
                    {t.isSample && (
                      <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-lg font-semibold text-[var(--ink-primary)]">
                    {t.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-3 text-xs text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.totalQuestions} questions
                    </span>
                  </p>
                  {!t.available && t.availabilityNote && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--error-rust)]">
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.availabilityNote}</span>
                    </p>
                  )}
                </div>

                {t.available ? (
                  <Link
                    href={`/tests/${t.id}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
                  >
                    Open briefing →
                  </Link>
                ) : (
                  <span className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl border border-[var(--border-rule)] px-4 text-xs font-medium text-[var(--ink-muted)]">
                    Unavailable
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Syllabus Roadmap: Subject & Chapter Practice */}
      <section aria-labelledby="practice-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="practice-heading"
              className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
            >
              Syllabus Roadmap &amp; Chapter Practice
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Organized by official TS &amp; AP EAPCET units. Select a unit to
              expand its chapter drills.
            </p>
          </div>

          {!forceExpandAll && allVisibleUnitKeys.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAllUnits}
                className="min-h-[36px] rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAllUnits}
                className="min-h-[36px] rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                Collapse all
              </button>
            </div>
          )}
        </div>

        {groupedPractice.length === 0 ? (
          <p className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
            No chapters match your current filter. Try clearing the search or
            switching subjects.
          </p>
        ) : (
          <div className="space-y-8">
            {groupedPractice.map((subjGroup) => (
              <div key={subjGroup.subjectKey} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-2">
                  <div className="flex items-center gap-2">
                    <BookOpen
                      className="h-4 w-4 text-[var(--accent-forest)]"
                      aria-hidden="true"
                    />
                    <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                      {subjGroup.subjectLabel}
                    </h3>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-[var(--ink-muted)]">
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
                        className="overflow-hidden rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)]"
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`unit-panel-${unit.unitKey}`}
                          onClick={() => toggleUnit(unit.unitKey)}
                          className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                        >
                          <div className="flex items-center gap-2.5">
                            {expanded ? (
                              <ChevronDown
                                className="h-4 w-4 shrink-0 text-[var(--accent-forest)]"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-sm font-semibold text-[var(--ink-primary)]">
                              {unit.unitLabel}
                            </span>
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--ink-secondary)]">
                            {unitCompleted > 0
                              ? `${unitCompleted}/${unit.items.length} done`
                              : `${unit.items.length} chapters`}
                          </span>
                        </button>

                        {expanded && (
                          <div
                            id={`unit-panel-${unit.unitKey}`}
                            className="grid grid-cols-1 gap-3 border-t border-[var(--border-rule)] bg-[var(--bg-paper)] p-3 sm:grid-cols-2 sm:p-4 [content-visibility:auto]"
                          >
                            {unit.items.map((t) => {
                              const chapterNum =
                                t.lessonOrder < 100
                                  ? String(t.lessonOrder).padStart(2, "0")
                                  : null;

                              return (
                                <div
                                  key={t.id}
                                  className="flex flex-col justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
                                >
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
                                        {chapterNum && (
                                          <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--accent-forest)]">
                                            CH {chapterNum}
                                          </span>
                                        )}
                                        <span>
                                          {t.subject ?? t.mode.replace("_", " ")}
                                        </span>
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        {t.completedCount > 0 && (
                                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-forest)]">
                                            <CheckCircle2
                                              className="h-3 w-3"
                                              aria-hidden="true"
                                            />
                                            {t.bestScore !== null
                                              ? `Best ${t.bestScore}/${t.bestMaxScore ?? t.totalQuestions}`
                                              : "Completed"}
                                          </span>
                                        )}
                                        {t.isSample && (
                                          <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                                            SAMPLE
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <h4 className="mt-2 break-words text-base font-semibold text-[var(--ink-primary)]">
                                      {t.title}
                                    </h4>
                                    <p className="mt-1 text-xs tabular-nums text-[var(--ink-muted)]">
                                      {t.totalQuestions}Q • {t.durationMinutes}{" "}
                                      min • +{t.marksPerCorrect}/-
                                      {t.negativeMarks}
                                    </p>
                                  </div>

                                  <div className="mt-3">
                                    {t.available ? (
                                      <Link
                                        href={`/tests/${t.id}`}
                                        className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-4 py-2 text-xs font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
                                      >
                                        View instructions →
                                      </Link>
                                    ) : t.questionsPending ? (
                                      <span className="inline-flex items-center rounded-lg border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]">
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
      </section>

      {/* Previous Attempts */}
      <section aria-labelledby="attempts-heading" className="space-y-4">
        <h2
          id="attempts-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Previous Attempts
        </h2>
        {attempts.length === 0 ? (
          <p className="text-sm text-[var(--ink-secondary)]">
            You haven’t started a timed test yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
            {attempts.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
              >
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">
                    {a.testTitle}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {a.startedAt.slice(0, 16).replace("T", " ")} UTC •{" "}
                    {a.status}
                  </p>
                </div>
                {a.status === "IN_PROGRESS" ? (
                  <Link
                    href={`/attempts/${a.id}`}
                    className="inline-flex min-h-[40px] items-center rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)]"
                  >
                    Resume attempt
                  </Link>
                ) : (
                  <Link
                    href={`/attempts/${a.id}/result`}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[var(--accent-forest)]"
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
