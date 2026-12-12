"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, FileText, AlertCircle, CheckCircle2 } from "lucide-react";

export interface CatalogTestItem {
  id: string;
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

export function TestsCatalogView({ tests, attempts }: TestsCatalogViewProps) {
  const [targetFilter, setTargetFilter] = useState<"ALL" | "AP" | "TG" | "BOTH">(
    "ALL"
  );
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<
    "ALL" | "MATHS" | "PHYSICS" | "CHEMISTRY"
  >("ALL");

  const filtered = tests.filter((t) => {
    if (targetFilter !== "ALL" && t.examTarget !== targetFilter) return false;
    if (modeFilter !== "ALL" && t.mode !== modeFilter) return false;
    if (subjectFilter !== "ALL" && t.subject !== subjectFilter) return false;
    return true;
  });

  const fullMocks = filtered.filter((t) => t.mode === "FULL_MOCK");
  const practiceTests = filtered.filter((t) => t.mode !== "FULL_MOCK");

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
            <span>Timed Testing &amp; Review</span>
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
              className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold ${
                targetFilter === code
                  ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </header>

      {/* Mode & Subject filter tabs */}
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
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium ${
                modeFilter === mode
                  ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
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
              onClick={() => setSubjectFilter(subj)}
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium ${
                subjectFilter === subj
                  ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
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
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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

      {/* Subject & Chapter Practice */}
      <section aria-labelledby="practice-heading" className="space-y-4">
        <h2
          id="practice-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Subject &amp; Chapter Practice
        </h2>
        {practiceTests.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            No practice tests available yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {practiceTests.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
                      {t.subject ? `${t.subject} • ` : ""}
                      {t.examTarget} • {t.mode.replace("_", " ")}
                    </span>
                    {t.isSample && (
                      <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-[var(--ink-primary)]">
                    {t.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {t.totalQuestions}Q • {t.durationMinutes} min • +{t.marksPerCorrect}/-{t.negativeMarks}
                  </p>
                </div>

                <div className="mt-4">
                  {t.available ? (
                    <Link
                      href={`/tests/${t.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-4 py-2 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
                    >
                      View instructions →
                    </Link>
                  ) : t.questionsPending ? (
                    <span className="inline-flex items-center rounded-lg border border-[var(--border-rule)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                      {t.availabilityNote ?? "Questions coming soon."}
                    </span>
                  ) : (
                    <p className="text-xs text-[var(--error-rust)]">
                      {t.availabilityNote ?? "Insufficient verified questions."}
                    </p>
                  )}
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
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-forest)]" aria-hidden="true" />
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
