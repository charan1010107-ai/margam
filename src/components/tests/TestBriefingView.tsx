"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Clock, FileText, ShieldCheck } from "lucide-react";

interface TestBriefingViewProps {
  test: {
    id: string;
    title: string;
    mode: string;
    examTarget: string;
    year: number;
    durationMinutes: number;
    totalQuestions: number;
    marksPerCorrect: number;
    negativeMarks: number;
    languageCoverage: string[];
    isSample: boolean;
  };
}

export function TestBriefingView({ test }: TestBriefingViewProps) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStart = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/tests/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: test.id }),
      });
      const data = (await res.json()) as { attemptId?: string; error?: string };
      if (!res.ok || !data.attemptId) {
        setError(data.error ?? "Unable to start test.");
        return;
      }
      router.push(`/attempts/${data.attemptId}`);
    } catch {
      setError("Network error while starting test.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/tests"
        className="inline-flex min-h-[40px] items-center text-sm font-semibold text-[var(--accent-forest)] hover:underline"
      >
        ← Back to Tests
      </Link>

      <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            {test.examTarget} • {test.mode.replace("_", " ")}
          </span>
          {test.isSample && (
            <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
              SAMPLE
            </span>
          )}
        </div>

        <h1 className="mt-2 font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          {test.title}
        </h1>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--border-rule)] py-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Duration</dt>
            <dd className="mt-1 flex items-center gap-1 font-semibold tabular-nums">
              <Clock className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
              {test.durationMinutes} min
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Questions</dt>
            <dd className="mt-1 flex items-center gap-1 font-semibold tabular-nums">
              <FileText className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
              {test.totalQuestions}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Marking</dt>
            <dd className="mt-1 font-semibold tabular-nums">
              +{test.marksPerCorrect} / -{test.negativeMarks}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Languages</dt>
            <dd className="mt-1 font-semibold uppercase">
              {test.languageCoverage.join(", ")}
            </dd>
          </div>
        </dl>

        <ul className="mt-5 space-y-2 text-sm text-[var(--ink-secondary)]">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-forest)]" aria-hidden="true" />
            <span>
              Timer runs on the server. Reloading the page recovers your exact
              remaining time and saved responses.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-forest)]" aria-hidden="true" />
            <span>
              Ask Margi and hints are suppressed during active timed attempts.
            </span>
          </li>
        </ul>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            disabled={starting}
            onClick={handleStart}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-6 py-3 text-base font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)] disabled:opacity-60"
          >
            {starting ? "Preparing test…" : "Start timed test"}
          </button>
        </div>
      </div>
    </div>
  );
}
