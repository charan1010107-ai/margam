"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, RotateCcw } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { MathText } from "@/components/MathText";
import { MargiHeroCat } from "@/components/MargiIllustrations";

export interface PublicPreviewQuestion {
  id: string;
  externalId: string;
  subject: "MATHS" | "PHYSICS" | "CHEMISTRY";
  chapter: string;
  difficulty: string;
  stem: string;
  options: Array<{ id: string; text: string }>;
  sourceTitle: string;
  sourceUrl: string;
  verifiedAt: string;
  isSample: boolean;
}

interface CheckResult {
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
  sourceTitle: string;
  sourceUrl: string;
  verifiedAt: string;
}

interface HeroPreviewProps {
  locale: Locale;
  dict: Dictionary;
  questions: PublicPreviewQuestion[];
  mode: "questions" | "planner";
}

const SUBJECT_ORDER: Array<"MATHS" | "PHYSICS" | "CHEMISTRY"> = [
  "MATHS",
  "PHYSICS",
  "CHEMISTRY",
];

export function HeroPreview({
  locale,
  dict,
  questions,
  mode,
}: HeroPreviewProps) {
  const [activeSubject, setActiveSubject] = useState<
    "MATHS" | "PHYSICS" | "CHEMISTRY"
  >(questions[0]?.subject ?? "MATHS");
  const [selectedByQ, setSelectedByQ] = useState<Record<string, string>>({});
  const [resultByQ, setResultByQ] = useState<Record<string, CheckResult>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tailTrigger, setTailTrigger] = useState(0);

  // Planner fallback state (when no approved preview questions exist)
  const [plannerExam, setPlannerExam] = useState<"AP" | "TG" | "BOTH">("AP");
  const [plannerSubjects, setPlannerSubjects] = useState<string[]>([
    "MATHS",
    "PHYSICS",
  ]);
  const [plannerMinutes, setPlannerMinutes] = useState<number>(45);

  const activeQuestion =
    questions.find((q) => q.subject === activeSubject) ?? questions[0] ?? null;

  const triggerTail = () => {
    setTailTrigger((n) => n + 1);
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    triggerTail();
    setErrorMsg(null);
    setSelectedByQ((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleCheck = async () => {
    if (!activeQuestion) return;
    const selectedOptionId = selectedByQ[activeQuestion.id];
    if (!selectedOptionId) return;

    triggerTail();
    setLoadingId(activeQuestion.id);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/preview-questions/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: activeQuestion.id,
          selectedOptionId,
          locale,
        }),
      });
      if (!res.ok) {
        setErrorMsg(dict.preview.errorCheck);
        return;
      }
      const data = (await res.json()) as CheckResult;
      setResultByQ((prev) => ({ ...prev, [activeQuestion.id]: data }));
    } catch {
      setErrorMsg(dict.preview.errorCheck);
    } finally {
      setLoadingId(null);
    }
  };

  const handleClear = (questionId: string) => {
    setSelectedByQ((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setResultByQ((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setErrorMsg(null);
  };

  const togglePlannerSubject = (sub: string) => {
    triggerTail();
    setPlannerSubjects((prev) => {
      if (prev.includes(sub)) {
        return prev.length > 1 ? prev.filter((s) => s !== sub) : prev;
      }
      return [...prev, sub];
    });
  };

  const selectedOption = activeQuestion
    ? selectedByQ[activeQuestion.id]
    : undefined;
  const checkResult = activeQuestion
    ? resultByQ[activeQuestion.id]
    : undefined;

  return (
    <div id="preview" className="relative scroll-mt-24">
      {/* Margi leaning over the top edge of the open notebook */}
      <div className="mb-[-14px] flex items-end justify-between px-4">
        <span className="sr-only">{dict.hero.margiCaption}</span>
        <div key={tailTrigger} className="ml-auto">
          <MargiHeroCat
            tailActive={tailTrigger > 0}
            caption={dict.hero.margiCaption}
          />
        </div>
      </div>

      {/* Open paper exercise surface */}
      <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {dict.preview.title}
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              {dict.preview.guestNote}
            </p>
          </div>
          {activeQuestion?.isSample && mode === "questions" && (
            <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold tracking-wide text-[var(--accent-marigold-ink)]">
              {dict.hero.sampleBadge}
            </span>
          )}
        </div>

        {mode === "questions" && activeQuestion ? (
          <>
            {/* Subject tabs */}
            <div
              role="tablist"
              aria-label={dict.preview.title}
              className="mt-3 flex gap-1 overflow-x-auto border-b border-[var(--border-rule)]"
            >
              {SUBJECT_ORDER.filter((sub) =>
                questions.some((q) => q.subject === sub)
              ).map((sub) => {
                const isSelected = activeQuestion.subject === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveSubject(sub);
                      setErrorMsg(null);
                      triggerTail();
                    }}
                    className={`relative min-h-[44px] flex-none px-3.5 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "text-[var(--accent-forest)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {dict.preview.subjects[sub]}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-[var(--accent-forest)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Chapter & difficulty */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-medium text-[var(--ink-secondary)]">
                {activeQuestion.chapter}
              </span>
              <span>
                {dict.preview.difficulty}: {activeQuestion.difficulty}
              </span>
            </div>

            {/* Question stem */}
            <div className="mt-3 text-base leading-relaxed text-[var(--ink-primary)]">
              <MathText text={activeQuestion.stem} />
            </div>

            {/* Radio options */}
            <fieldset className="mt-4 space-y-2">
              <legend className="sr-only">{dict.preview.selectOption}</legend>
              {activeQuestion.options.map((opt, idx) => {
                const isChosen = selectedOption === opt.id;
                const isCorrectOpt = checkResult?.correctOptionId === opt.id;
                const isWrongChosen =
                  checkResult && isChosen && !checkResult.isCorrect;

                let borderClass = "border-[var(--border-rule)]";
                let bgClass = "bg-[var(--bg-paper)]";
                if (checkResult && isCorrectOpt) {
                  borderClass = "border-[var(--accent-forest)]";
                  bgClass = "bg-[var(--bg-subtle)]";
                } else if (isWrongChosen) {
                  borderClass = "border-[var(--error-rust)]";
                  bgClass = "bg-[var(--error-bg)]";
                } else if (isChosen) {
                  borderClass = "border-[var(--accent-forest)]";
                  bgClass = "bg-[var(--bg-subtle)]";
                }

                return (
                  <label
                    key={opt.id}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${borderClass} ${bgClass}`}
                  >
                    <input
                      type="radio"
                      name={`preview-q-${activeQuestion.id}`}
                      value={opt.id}
                      checked={isChosen}
                      onChange={() =>
                        handleSelectOption(activeQuestion.id, opt.id)
                      }
                      className="h-4 w-4 accent-[var(--accent-forest)]"
                    />
                    <span className="font-semibold text-[var(--ink-muted)]">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1 text-[var(--ink-primary)]">
                      <MathText text={opt.text} />
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 flex items-center gap-2 rounded-lg bg-[var(--error-bg)] px-3 py-2 text-sm text-[var(--error-rust)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </p>
            )}

            {/* Action buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!selectedOption || loadingId === activeQuestion.id}
                onClick={handleCheck}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] transition-colors hover:bg-[var(--accent-forest-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingId === activeQuestion.id
                  ? dict.preview.checking
                  : dict.preview.checkAnswer}
              </button>

              {(selectedOption || checkResult) && (
                <button
                  type="button"
                  onClick={() => handleClear(activeQuestion.id)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-rule)] px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.preview.tryAnother}</span>
                </button>
              )}
            </div>

            {/* Reviewed explanation after check */}
            {checkResult && (
              <div
                aria-live="polite"
                className="mt-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {checkResult.isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent-forest)]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {dict.preview.correctLabel}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[var(--error-rust)]">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      {dict.preview.incorrectLabel}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {dict.preview.explanationHeading}
                </p>
                <div className="mt-1 text-sm leading-relaxed text-[var(--ink-primary)]">
                  <MathText text={checkResult.explanation} />
                </div>
                <p className="mt-3 border-t border-[var(--border-rule)] pt-2 text-xs text-[var(--ink-muted)]">
                  {dict.preview.sourceLabel}: {checkResult.sourceTitle} •{" "}
                  {dict.preview.verifiedLabel}:{" "}
                  {checkResult.verifiedAt.slice(0, 10)}
                </p>
              </div>
            )}
          </>
        ) : (
          /* Working Subject Planner fallback when no approved public questions exist */
          <div className="mt-4 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                {dict.preview.emptyTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {dict.preview.emptySubtitle}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {dict.preview.plannerExamLabel}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ["AP", dict.preview.plannerExamAp],
                    ["TG", dict.preview.plannerExamTg],
                    ["BOTH", dict.preview.plannerExamBoth],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={plannerExam === code}
                    onClick={() => {
                      setPlannerExam(code);
                      triggerTail();
                    }}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-sm font-medium ${
                      plannerExam === code
                        ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {dict.preview.plannerSubjectsLabel}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SUBJECT_ORDER.map((sub) => {
                  const active = plannerSubjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePlannerSubject(sub)}
                      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-sm font-medium ${
                        active
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {dict.preview.subjects[sub]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="planner-minutes"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]"
              >
                {dict.preview.plannerMinutesLabel}:{" "}
                <span className="tabular-nums text-[var(--ink-primary)]">
                  {plannerMinutes} min
                </span>
              </label>
              <input
                id="planner-minutes"
                type="range"
                min={15}
                max={120}
                step={15}
                value={plannerMinutes}
                onChange={(e) => setPlannerMinutes(Number(e.target.value))}
                className="mt-2 h-2 w-full accent-[var(--accent-forest)]"
              />
            </div>

            <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3.5 text-sm text-[var(--ink-primary)]">
              <span className="font-semibold">
                {dict.preview.plannerSummaryPrefix}{" "}
              </span>
              {plannerExam} •{" "}
              {plannerSubjects
                .map(
                  (s) =>
                    dict.preview.subjects[
                      s as "MATHS" | "PHYSICS" | "CHEMISTRY"
                    ]
                )
                .join(", ")}{" "}
              • <span className="tabular-nums">{plannerMinutes} min/day</span>
            </div>

            <Link
              href={`/signup?exam=${plannerExam}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
            >
              {dict.preview.plannerContinue}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
