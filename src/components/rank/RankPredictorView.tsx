"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Sparkles, TrendingUp, Trophy } from "lucide-react";
import { predictEapcetRank, type SubjectScoreStat } from "@/lib/rank-predictor";

interface LatestMockSnapshot {
  testTitle: string;
  maths: number;
  physics: number;
  chemistry: number;
  total: number;
}

interface RankPredictorViewProps {
  latestMock?: LatestMockSnapshot | null;
}

const REFERENCE_BANDS = [
  { marks: "80 and above", min: 80, range: "~1 – 3,700" },
  { marks: "75 – 79", min: 75, range: "~2,600 – 5,000" },
  { marks: "70 – 74", min: 70, range: "~4,000 – 7,500" },
  { marks: "65 – 69", min: 65, range: "~6,100 – 11,000" },
  { marks: "60 – 64", min: 60, range: "~9,200 – 16,000" },
  { marks: "55 – 59", min: 55, range: "~14,400 – 25,000" },
  { marks: "50 – 54", min: 50, range: "~24,000 – 45,000" },
  { marks: "45 – 49", min: 45, range: "~44,000 – 83,000" },
  { marks: "40 – 44", min: 40, range: "~82,000 – 1,36,000" },
  { marks: "Below 40", min: 0, range: "~1,36,000+ (Below 25% OC Qualifying)" },
];

function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function RankPredictorView({ latestMock = null }: RankPredictorViewProps) {
  const [maths, setMaths] = useState(latestMock?.maths ?? 32);
  const [physics, setPhysics] = useState(latestMock?.physics ?? 15);
  const [chemistry, setChemistry] = useState(latestMock?.chemistry ?? 14);

  const totalScore = maths + physics + chemistry;

  const subjectStats: SubjectScoreStat[] = [
    {
      subject: "MATHS",
      correct: maths,
      incorrect: 80 - maths,
      skipped: 0,
      total: 80,
    },
    {
      subject: "PHYSICS",
      correct: physics,
      incorrect: 40 - physics,
      skipped: 0,
      total: 40,
    },
    {
      subject: "CHEMISTRY",
      correct: chemistry,
      incorrect: 40 - chemistry,
      skipped: 0,
      total: 40,
    },
  ];

  const prediction = predictEapcetRank({
    score: totalScore,
    maxScore: 160,
    subjectStats,
  });

  const activeBandMin =
    REFERENCE_BANDS.find((b) => totalScore >= b.min)?.min ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#EDFBE2] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#2E740E]">
            TG &amp; AP EAPCET Engineering
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            Rank &amp; Score Predictor
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Adjust your expected Maths, Physics, and Chemistry marks (out of 160) to preview your estimated rank range.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {latestMock && (
            <button
              type="button"
              onClick={() => {
                setMaths(latestMock.maths);
                setPhysics(latestMock.physics);
                setChemistry(latestMock.chemistry);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111315] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Load latest mock ({latestMock.total}/160)</span>
            </button>
          )}
          <Link
            href="/tests"
            className="inline-flex min-h-[38px] items-center rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
          >
            Take a 160-Q Mock →
          </Link>
        </div>
      </header>

      {/* Main Bento Grid: Sliders + Live Lime-Green Rank Prediction */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Subject Sliders */}
        <section
          aria-label="Score inputs"
          className="space-y-5 rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
              Enter Expected Marks
            </h2>
            <span className="rounded-full bg-[#111315] px-3.5 py-1 font-mono text-sm font-semibold text-white tabular-nums">
              {totalScore} / 160
            </span>
          </div>

          {/* Quick Preset Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              Presets:
            </span>
            {[
              { label: "42 (Qualifying)", m: 22, p: 10, c: 10 },
              { label: "61 (Mid ~12k)", m: 32, p: 15, c: 14 },
              { label: "76 (Strong)", m: 40, p: 18, c: 18 },
              { label: "92 (Top 3k)", m: 48, p: 22, c: 22 },
              { label: "115 (Top 1k)", m: 60, p: 28, c: 27 },
            ].map((preset) => {
              const presetTotal = preset.m + preset.p + preset.c;
              const isSelected = totalScore === presetTotal && maths === preset.m;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMaths(preset.m);
                    setPhysics(preset.p);
                    setChemistry(preset.c);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[#EDFBE2]/60"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Subject Sliders */}
          <div className="space-y-4 pt-1">
            {[
              { label: "Mathematics", max: 80, value: maths, setter: setMaths },
              { label: "Physics", max: 40, value: physics, setter: setPhysics },
              { label: "Chemistry", max: 40, value: chemistry, setter: setChemistry },
            ].map((sub) => (
              <div
                key={sub.label}
                className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={`slider-${sub.label}`}
                    className="text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    {sub.label}{" "}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      (0–{sub.max})
                    </span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={sub.max}
                    value={sub.value}
                    onChange={(e) =>
                      sub.setter(clamp(Number(e.target.value), 0, sub.max))
                    }
                    aria-label={`${sub.label} marks`}
                    className="w-20 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-right font-mono text-sm font-semibold text-[var(--ink-primary)]"
                  />
                </div>
                <input
                  id={`slider-${sub.label}`}
                  type="range"
                  min={0}
                  max={sub.max}
                  value={sub.value}
                  onChange={(e) => sub.setter(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer accent-[#3B8B16]"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Right: Lime-Green Prediction Card + Caution */}
        <section className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="flex flex-1 flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#8BE148] via-[#65C92A] to-[#3B8B16] p-6 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Predicted Rank Range</span>
              </span>
              <span className="rounded-full bg-[#111315]/85 px-3 py-1 text-xs font-semibold text-white">
                {prediction.percentileEstimate}ile
              </span>
            </div>

            <div className="my-6">
              <p className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
                {prediction.rankBand}
              </p>
              <p className="mt-2 text-sm text-white/95">
                {totalScore}/160 marks •{" "}
                {prediction.qualified
                  ? "Meets 25% qualifying mark (40/160)"
                  : "Below 25% OC/BC qualifying mark (40/160)"}
              </p>
            </div>

            <div className="space-y-2">
              {prediction.nextMilestoneScore !== null &&
                prediction.marksNeededForNext > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl bg-black/15 px-4 py-3 text-xs font-semibold">
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      +{prediction.marksNeededForNext} marks needed to reach{" "}
                      {prediction.nextMilestoneLabel} (
                      {prediction.nextMilestoneScore}/160)
                    </span>
                  </div>
                )}

              {prediction.bestBoostSubject &&
                prediction.bestBoostPotential > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-xs font-medium">
                    <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Biggest headroom: <strong>{prediction.bestBoostSubject}</strong>{" "}
                      ({prediction.bestBoostPotential} remaining marks available)
                    </span>
                  </div>
                )}
            </div>
          </div>

          {/* Explicit Caution Card */}
          <div className="rounded-[24px] border border-[var(--accent-marigold)]/40 bg-[var(--bg-surface)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)] shadow-sm">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
              <AlertTriangle
                className="h-4 w-4 text-[var(--accent-marigold-ink)]"
                aria-hidden="true"
              />
              <span>Caution — Predictive Estimate Only</span>
            </p>
            <p className="mt-1">
              These ranges are calibrated from previous years&rsquo; (2024–2025)
              TG EAPCET Engineering normalization data. Actual ranks change every
              year depending on paper difficulty, shift normalization, and total
              applicants. SC/ST candidates have no minimum qualifying mark.
            </p>
          </div>
        </section>
      </div>

      {/* Reference Table */}
      <section
        aria-labelledby="ref-table-heading"
        className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm"
      >
        <h2
          id="ref-table-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Predictive Marks vs. Rank Reference (2024–2025 Baseline)
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Your current score ({totalScore}/160) is highlighted below.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] text-xs uppercase text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-2.5">Normalized Marks (Out of 160)</th>
                <th className="px-4 py-2.5">Estimated Engineering Rank Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {REFERENCE_BANDS.map((row) => {
                const isActive = row.min === activeBandMin;
                return (
                  <tr
                    key={row.marks}
                    className={
                      isActive ? "bg-[#EDFBE2] font-semibold text-[#111315]" : ""
                    }
                  >
                    <td className="px-4 py-2.5">{row.marks}</td>
                    <td className="px-4 py-2.5 font-mono">{row.range}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
