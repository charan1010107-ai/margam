"use client";

import { useState } from "react";
import { Calendar, Clock, Layers, Check, Flag, Circle } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

interface StudyWalkthroughProps {
  dict: Dictionary["walkthrough"];
}

type Mode = "today" | "timed" | "revision";

export function StudyWalkthrough({ dict }: StudyWalkthroughProps) {
  const [mode, setMode] = useState<Mode>("today");
  const [cardRevealed, setCardRevealed] = useState(false);

  return (
    <section
      id="how-it-works"
      aria-labelledby="walkthrough-heading"
      className="scroll-mt-24 border-t border-[var(--border-rule)] py-14 sm:py-16"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--accent-forest)]"
            >
              <span className="h-[2px] w-7 rounded bg-[var(--pencil-line)]" />
              {dict.sectionNumber}
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {dict.eyebrow}
            </p>
          </div>
          <h2
            id="walkthrough-heading"
            className="mt-2 text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl"
          >
            {dict.title}
          </h2>
          <p className="mt-2 max-w-2xl text-base text-[var(--ink-secondary)]">
            {dict.subtitle}
          </p>
        </div>

        <span className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
          {dict.previewBadge}
        </span>
      </div>

      {/* Mode tablist */}
      <div
        role="tablist"
        aria-label={dict.title}
        className="mt-6 flex gap-2 overflow-x-auto border-b border-[var(--border-rule)]"
      >
        {(
          [
            { id: "today", label: dict.tabs.today, Icon: Calendar },
            { id: "timed", label: dict.tabs.timed, Icon: Clock },
            { id: "revision", label: dict.tabs.revision, Icon: Layers },
          ] as const
        ).map(({ id, label, Icon }) => {
          const selected = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setMode(id)}
              className={`relative inline-flex min-h-[44px] flex-none items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                selected
                  ? "text-[var(--accent-forest)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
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

      {/* Preview panel */}
      <div className="mt-6 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 sm:p-8">
        {mode === "today" && (
          <div className="grid gap-6 md:grid-cols-[240px_1fr]">
            <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {dict.today.streakLabel}
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-[var(--accent-forest)]">
                {dict.today.streakDays}
              </p>
              <div className="mt-3 flex gap-1.5" aria-hidden="true">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <span
                    key={i}
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-medium ${
                      i < 4
                        ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                        : "border border-[var(--border-rule)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[var(--ink-primary)]">
                {dict.today.heading}
              </h3>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {dict.today.description}
              </p>
              <ul className="mt-4 divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
                {dict.today.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between py-3 text-sm text-[var(--ink-primary)]"
                  >
                    <span>{item}</span>
                    {idx === 2 && (
                      <Check
                        className="h-4 w-4 text-[var(--accent-forest)]"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {mode === "timed" && (
          <div className="grid gap-6 md:grid-cols-[1fr_280px]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                <Clock className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
                <span>{dict.timed.timerLabel}</span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[var(--ink-primary)]">
                {dict.timed.heading}
              </h3>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {dict.timed.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[var(--accent-forest)]" aria-hidden="true" />
                  {dict.timed.states[0]}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flag className="h-3.5 w-3.5 text-[var(--accent-marigold-ink)]" aria-hidden="true" />
                  {dict.timed.states[1]}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Circle className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                  {dict.timed.states[2]}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {dict.timed.paletteLabel}
              </p>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {Array.from({ length: 10 }, (_, idx) => {
                  const num = idx + 1;
                  const state =
                    num <= 4 ? "answered" : num === 5 ? "flagged" : "unvisited";
                  return (
                    <span
                      key={num}
                      className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums ${
                        state === "answered"
                          ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                          : state === "flagged"
                            ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)] text-[var(--accent-marigold-ink)]"
                            : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {num}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {mode === "revision" && (
          <div className="grid gap-6 md:grid-cols-[1fr_320px]">
            <div>
              <h3 className="text-xl font-semibold text-[var(--ink-primary)]">
                {dict.revision.heading}
              </h3>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {dict.revision.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {dict.revision.ratings.map((r) => (
                  <span
                    key={r}
                    className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-5">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {dict.revision.cardPrompt}
              </p>
              {cardRevealed && (
                <p className="mt-3 border-t border-[var(--border-rule)] pt-3 font-mono text-base font-semibold text-[var(--accent-forest)]">
                  {dict.revision.cardAnswer}
                </p>
              )}
              <button
                type="button"
                onClick={() => setCardRevealed((v) => !v)}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
              >
                {cardRevealed
                  ? dict.revision.hideLabel
                  : dict.revision.revealLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
