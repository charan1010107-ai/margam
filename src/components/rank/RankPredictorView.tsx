"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { predictEapcetRank, type SubjectScoreStat } from "@/lib/rank-predictor";
import cutoffsData from "@/data/tgeapcet-2025-cutoffs.json";

type CutoffCategory =
  | "OC"
  | "EWS"
  | "BC_A"
  | "BC_B"
  | "BC_C"
  | "BC_D"
  | "BC_E"
  | "SC_I"
  | "SC_II"
  | "SC_III"
  | "ST";

type CutoffGender = "BOYS" | "GIRLS";
type CutoffKey = `${CutoffCategory}_${CutoffGender}`;

interface CutoffEntry {
  inst: string;
  name: string;
  place: string;
  type: "UNIV" | "PVT" | "GOV" | "SF";
  branch: string;
  branchName: string;
  cutoffs: Record<CutoffKey, number | null>;
}

const CUTOFF_ENTRIES = cutoffsData as CutoffEntry[];

const CATEGORY_OPTIONS: { value: CutoffCategory; label: string }[] = [
  { value: "OC", label: "OC" },
  { value: "EWS", label: "EWS" },
  { value: "BC_A", label: "BC-A" },
  { value: "BC_B", label: "BC-B" },
  { value: "BC_C", label: "BC-C" },
  { value: "BC_D", label: "BC-D" },
  { value: "BC_E", label: "BC-E" },
  { value: "SC_I", label: "SC-I" },
  { value: "SC_II", label: "SC-II" },
  { value: "SC_III", label: "SC-III" },
  { value: "ST", label: "ST" },
];

type BranchFilter = "ALL" | "CSE_AI" | "ECE_EEE" | "CORE";

function getEstimatedRankBounds(score: number): [number, number] {
  if (score >= 80) return [1, 3700];
  if (score >= 75) return [2600, 5000];
  if (score >= 70) return [4000, 7500];
  if (score >= 65) return [6100, 11000];
  if (score >= 60) return [9200, 16000];
  if (score >= 55) return [14400, 25000];
  if (score >= 50) return [24000, 45000];
  if (score >= 45) return [44000, 83000];
  if (score >= 40) return [82000, 136000];
  return [136000, 180000];
}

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
  {
    marks: "80 and above",
    min: 80,
    preset: { m: 44, p: 20, c: 20 },
    range: "~1 – 3,700",
    meaning: "Top Govt & University colleges (JNTU, OU, CBIT, VNR CSE/ECE)",
  },
  {
    marks: "75 – 79",
    min: 75,
    preset: { m: 39, p: 19, c: 19 },
    range: "~2,600 – 5,000",
    meaning: "Top-tier CSE / IT / ECE seats in premier state & private colleges",
  },
  {
    marks: "70 – 74",
    min: 70,
    preset: { m: 37, p: 18, c: 17 },
    range: "~4,000 – 7,500",
    meaning: "Strong top-10 private & university core/circuit branches",
  },
  {
    marks: "65 – 69",
    min: 65,
    preset: { m: 35, p: 16, c: 16 },
    range: "~6,100 – 11,000",
    meaning: "Good reputed engineering colleges (ECE, EEE, Mechanical, CSE)",
  },
  {
    marks: "60 – 64",
    min: 60,
    preset: { m: 32, p: 15, c: 14 },
    range: "~9,200 – 16,000",
    meaning: "Solid mid-tier rank; wide choice of state engineering branches",
  },
  {
    marks: "55 – 59",
    min: 55,
    preset: { m: 29, p: 14, c: 14 },
    range: "~14,400 – 25,000",
    meaning: "Good private engineering options across major cities",
  },
  {
    marks: "50 – 54",
    min: 50,
    preset: { m: 26, p: 13, c: 13 },
    range: "~24,000 – 45,000",
    meaning: "Standard state counselling seats across many branches",
  },
  {
    marks: "45 – 49",
    min: 45,
    preset: { m: 23, p: 12, c: 12 },
    range: "~44,000 – 83,000",
    meaning: "Qualifying zone; +10 marks jumps you up ~35,000+ ranks!",
  },
  {
    marks: "40 – 44",
    min: 40,
    preset: { m: 22, p: 10, c: 10 },
    range: "~82,000 – 1,36,000",
    meaning: "Meets 25% OC/BC qualifying mark (40/160)",
  },
  {
    marks: "Below 40",
    min: 0,
    preset: { m: 18, p: 8, c: 8 },
    range: "~1,36,000+",
    meaning: "Below 25% OC/BC qualifying mark (SC/ST has no minimum)",
  },
];

function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function RankPredictorView({
  latestMock = null,
}: RankPredictorViewProps) {
  const hasUsableMock = Boolean(latestMock && latestMock.total > 0);
  const [inputMode, setInputMode] = useState<"subjects" | "total">("subjects");
  const [maths, setMaths] = useState(hasUsableMock ? latestMock!.maths : 32);
  const [physics, setPhysics] = useState(
    hasUsableMock ? latestMock!.physics : 15
  );
  const [chemistry, setChemistry] = useState(
    hasUsableMock ? latestMock!.chemistry : 14
  );

  // Raw string drafts so backspacing/typing feels natural without snapping to 0 mid-edit
  const [mathsDraft, setMathsDraft] = useState(String(hasUsableMock ? latestMock!.maths : 32));
  const [physicsDraft, setPhysicsDraft] = useState(String(hasUsableMock ? latestMock!.physics : 15));
  const [chemistryDraft, setChemistryDraft] = useState(String(hasUsableMock ? latestMock!.chemistry : 14));
  const [totalDraft, setTotalDraft] = useState(
    String(hasUsableMock ? latestMock!.total : 61)
  );

  // College Predictor state
  const [category, setCategory] = useState<CutoffCategory>("OC");
  const [gender, setGender] = useState<CutoffGender>("BOYS");
  const [branchFilter, setBranchFilter] = useState<BranchFilter>("ALL");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [customRankDraft, setCustomRankDraft] = useState("");

  const applyScores = (m: number, p: number, c: number) => {
    const cm = clamp(m, 0, 80);
    const cp = clamp(p, 0, 40);
    const cc = clamp(c, 0, 40);
    setMaths(cm);
    setPhysics(cp);
    setChemistry(cc);
    setMathsDraft(String(cm));
    setPhysicsDraft(String(cp));
    setChemistryDraft(String(cc));
    setTotalDraft(String(cm + cp + cc));
  };

  const applyTotalScore = (raw: string) => {
    setTotalDraft(raw);
    if (raw.trim() === "") return;
    const tot = clamp(Number(raw), 0, 160);
    const m = Math.min(80, Math.round(tot * 0.5));
    const rem = tot - m;
    const p = Math.min(40, Math.ceil(rem / 2));
    const c = Math.min(40, Math.max(0, rem - p));
    setMaths(m);
    setPhysics(p);
    setChemistry(c);
    setMathsDraft(String(m));
    setPhysicsDraft(String(p));
    setChemistryDraft(String(c));
  };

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

  const activeBand =
    REFERENCE_BANDS.find((b) => totalScore >= b.min) ??
    REFERENCE_BANDS[REFERENCE_BANDS.length - 1]!;

  const [estMinRank, estMaxRank] = getEstimatedRankBounds(totalScore);
  const estMidRank = Math.round((estMinRank + estMaxRank) / 2);
  const parsedCustomRank =
    customRankDraft.trim() !== "" && Number(customRankDraft) > 0
      ? Math.round(Number(customRankDraft))
      : null;

  const activeMinRank = parsedCustomRank ?? estMinRank;
  const activeMaxRank = parsedCustomRank ?? estMaxRank;
  const cutoffKey: CutoffKey = `${category}_${gender}`;

  const matchedColleges = useMemo(() => {
    const query = collegeSearch.trim().toLowerCase();
    return CUTOFF_ENTRIES.map((entry) => {
      const closingRank = entry.cutoffs[cutoffKey];
      if (closingRank === null || closingRank === undefined) return null;

      if (branchFilter === "CSE_AI" && !["CSE", "CSM", "AIM"].includes(entry.branch)) {
        return null;
      }
      if (branchFilter === "ECE_EEE" && !["ECE", "EEE"].includes(entry.branch)) {
        return null;
      }
      if (branchFilter === "CORE" && !["MEC", "CIV", "ANE"].includes(entry.branch)) {
        return null;
      }

      if (
        query &&
        !entry.name.toLowerCase().includes(query) &&
        !entry.inst.toLowerCase().includes(query) &&
        !entry.place.toLowerCase().includes(query) &&
        !entry.branch.toLowerCase().includes(query) &&
        !entry.branchName.toLowerCase().includes(query)
      ) {
        return null;
      }

      let chance: "High Chance" | "Target" | "Stretch" | null = null;
      if (closingRank >= activeMaxRank) {
        chance = "High Chance";
      } else if (closingRank >= activeMinRank) {
        chance = "Target";
      } else if (closingRank >= Math.round(activeMinRank * 0.75)) {
        chance = "Stretch";
      }

      if (!chance) return null;

      return { ...entry, closingRank, chance };
    })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.closingRank - b.closingRank);
  }, [activeMaxRank, activeMinRank, branchFilter, collegeSearch, cutoffKey]);

  // Dynamic visual theme based on score tier
  const cardGradient =
    totalScore >= 80
      ? "from-[#8BE148] via-[#49a61a] to-[#1f5c0b] text-white"
      : totalScore >= 60
        ? "from-[#65C92A] via-[#3B8B16] to-[#23590c] text-white"
        : totalScore >= 40
          ? "from-[#4d7c0f] via-[#365314] to-[#1a2e05] text-white"
          : "from-[#475569] via-[#334155] to-[#1e293b] text-white";

  const meterPct = Math.min(100, Math.round((totalScore / 120) * 100));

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
            Slide your expected Maths, Physics, and Chemistry marks (out of 160) to see your estimated rank, percentile, and college tier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasUsableMock && latestMock && (
            <button
              type="button"
              onClick={() =>
                applyScores(
                  latestMock.maths,
                  latestMock.physics,
                  latestMock.chemistry
                )
              }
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

      {/* Main Bento Grid: Typed Score Inputs + Live Rank Prediction */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Direct Numeric Score Inputs */}
        <section
          aria-label="Score inputs"
          className="space-y-5 rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
                Type Your Marks
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                No negative marking in EAPCET (+1 for every right answer)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setInputMode("subjects")}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    inputMode === "subjects"
                      ? "bg-[#111315] text-white"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  By Subject
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("total")}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    inputMode === "total"
                      ? "bg-[#111315] text-white"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  Total / 160
                </button>
              </div>
              <span className="rounded-full bg-[#111315] px-4 py-1.5 font-mono text-sm font-semibold text-white tabular-nums">
                {totalScore} / 160
              </span>
            </div>
          </div>

          {/* Quick Preset Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              Try a score:
            </span>
            {[
              { label: "42 • Qualifying", m: 22, p: 10, c: 10 },
              { label: "61 • ~12k Rank", m: 32, p: 15, c: 14 },
              { label: "72 • ~5k Rank", m: 37, p: 18, c: 17 },
              { label: "85 • Top 3.5k", m: 45, p: 20, c: 20 },
              { label: "110 • Top Zone", m: 58, p: 26, c: 26 },
            ].map((preset) => {
              const presetTotal = preset.m + preset.p + preset.c;
              const isSelected = totalScore === presetTotal && maths === preset.m;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyScores(preset.m, preset.p, preset.c)}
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

          {inputMode === "total" ? (
            <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-5">
              <label
                htmlFor="input-total-score"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Enter Total Expected Score{" "}
                <span className="text-xs font-normal text-[var(--ink-muted)]">
                  (0 to 160)
                </span>
              </label>
              <div className="mt-3 flex items-center gap-3">
                <input
                  id="input-total-score"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={160}
                  value={totalDraft}
                  onChange={(e) => applyTotalScore(e.target.value)}
                  onBlur={() => setTotalDraft(String(totalScore))}
                  placeholder="e.g. 61"
                  className="w-36 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-2xl font-semibold text-[var(--ink-primary)] focus:border-[#2e7d14] focus:outline-none"
                />
                <span className="text-sm font-medium text-[var(--ink-muted)]">
                  / 160 marks
                </span>
              </div>
              <p className="mt-2.5 text-xs text-[var(--ink-muted)]">
                Auto-split preview: Maths {maths}/80 • Physics {physics}/40 • Chemistry {chemistry}/40
              </p>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-3">
              {[
                {
                  label: "Mathematics",
                  max: 80,
                  value: maths,
                  draft: mathsDraft,
                  onDraft: (raw: string) => {
                    setMathsDraft(raw);
                    if (raw.trim() === "") return;
                    const v = clamp(Number(raw), 0, 80);
                    setMaths(v);
                    setTotalDraft(String(v + physics + chemistry));
                  },
                  onBlur: () => setMathsDraft(String(maths)),
                },
                {
                  label: "Physics",
                  max: 40,
                  value: physics,
                  draft: physicsDraft,
                  onDraft: (raw: string) => {
                    setPhysicsDraft(raw);
                    if (raw.trim() === "") return;
                    const v = clamp(Number(raw), 0, 40);
                    setPhysics(v);
                    setTotalDraft(String(maths + v + chemistry));
                  },
                  onBlur: () => setPhysicsDraft(String(physics)),
                },
                {
                  label: "Chemistry",
                  max: 40,
                  value: chemistry,
                  draft: chemistryDraft,
                  onDraft: (raw: string) => {
                    setChemistryDraft(raw);
                    if (raw.trim() === "") return;
                    const v = clamp(Number(raw), 0, 40);
                    setChemistry(v);
                    setTotalDraft(String(maths + physics + v));
                  },
                  onBlur: () => setChemistryDraft(String(chemistry)),
                },
              ].map((sub) => {
                const pct = Math.round((sub.value / sub.max) * 100);
                return (
                  <div
                    key={sub.label}
                    className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4"
                  >
                    <label
                      htmlFor={`input-${sub.label}`}
                      className="block text-sm font-semibold text-[var(--ink-primary)]"
                    >
                      {sub.label}
                    </label>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      Max {sub.max} • {pct}%
                    </p>
                    <div className="mt-3 flex items-baseline gap-2">
                      <input
                        id={`input-${sub.label}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={sub.max}
                        value={sub.draft}
                        onChange={(e) => sub.onDraft(e.target.value)}
                        onBlur={sub.onBlur}
                        className="w-full rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xl font-semibold text-[var(--ink-primary)] focus:border-[#2e7d14] focus:outline-none"
                      />
                      <span className="shrink-0 text-xs font-medium text-[var(--ink-muted)]">
                        /{sub.max}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Dynamic Tier Prediction Card + Caution */}
        <section className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div
            className={`flex flex-1 flex-col justify-between rounded-[28px] bg-gradient-to-br p-6 shadow-sm transition-colors duration-300 ${cardGradient}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Estimated Rank Range</span>
              </span>
              <span className="rounded-full bg-[#111315]/85 px-3 py-1 text-xs font-semibold text-white">
                {prediction.percentileEstimate}ile
              </span>
            </div>

            <div className="my-5 space-y-3">
              <p className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                {prediction.rankBand}
              </p>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-medium">
                {prediction.qualified ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#8ce043]" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                )}
                <span>
                  {totalScore}/160 marks •{" "}
                  {prediction.qualified
                    ? "Qualifies (≥ 25% OC/BC mark)"
                    : "Below 40/160 OC/BC qualifying mark"}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-white/90">
                {activeBand.meaning}
              </p>

              {/* Visual Score Meter */}
              <div className="space-y-1.5 pt-1">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    style={{ width: `${meterPct}%` }}
                    className="h-full rounded-full bg-[#8ce043] transition-all duration-300"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-medium text-white/75 tabular-nums">
                  <span>0</span>
                  <span>40 Pass</span>
                  <span>60 Mid</span>
                  <span>80+ Top</span>
                  <span>120+</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {prediction.nextMilestoneScore !== null &&
                prediction.marksNeededForNext > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl bg-black/20 px-4 py-3 text-xs font-semibold">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#8ce043]" aria-hidden="true" />
                    <span>
                      Just <strong>+{prediction.marksNeededForNext} marks</strong>{" "}
                      to reach {prediction.nextMilestoneLabel} (
                      {prediction.nextMilestoneScore}/160)
                    </span>
                  </div>
                )}

              {prediction.bestBoostSubject &&
                prediction.bestBoostPotential > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-xs font-medium">
                    <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Easiest gain: <strong>{prediction.bestBoostSubject}</strong>{" "}
                      ({prediction.bestBoostPotential} remaining marks available)
                    </span>
                  </div>
                )}
            </div>
          </div>

          {/* Explicit Caution Card */}
          <div className="rounded-[24px] border border-[#d97706]/30 bg-[#fffbeb]/80 p-4 text-xs leading-relaxed text-[#78350f] shadow-sm">
            <p className="flex items-center gap-1.5 font-semibold text-[#92400e]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Caution — Predictive Estimate Only</span>
            </p>
            <p className="mt-1">
              Calibrated from 2024–2025 TG EAPCET normalization data. Actual
              ranks vary every year by paper difficulty, shift normalization,
              and total applicants. SC/ST candidates have no minimum qualifying
              mark.
            </p>
          </div>
        </section>
      </div>

      {/* Interactive Reference Table */}
      <section
        aria-labelledby="ref-table-heading"
        className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="ref-table-heading"
              className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
            >
              Marks vs. Rank Guide (2024–2025 Baseline)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Your current score ({totalScore}/160) is highlighted — click any row to test that score.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] text-xs uppercase text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-2.5">Normalized Marks</th>
                <th className="px-4 py-2.5">Estimated Rank Range</th>
                <th className="px-4 py-2.5">What This Typically Means</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {REFERENCE_BANDS.map((row) => {
                const isActive = row.min === activeBand.min;
                return (
                  <tr
                    key={row.marks}
                    onClick={() =>
                      applyScores(row.preset.m, row.preset.p, row.preset.c)
                    }
                    className={`cursor-pointer transition-colors ${
                      isActive
                        ? "bg-[#EDFBE2] font-semibold text-[#111315]"
                        : "hover:bg-[var(--bg-paper)]"
                    }`}
                  >
                    <td className="px-4 py-3">{row.marks}</td>
                    <td className="px-4 py-3 font-mono">{row.range}</td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                      {row.meaning}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* College & Branch Predictor */}
      <section
        id="college-predictor"
        className="rounded-3xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EDFBE2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#267309]">
              <GraduationCap className="h-3.5 w-3.5" />
              TGEAPCET-2025 Final Phase Cutoffs
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-[var(--ink-primary)]">
              College & Branch Predictor
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Showing colleges matching{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                {parsedCustomRank
                  ? `Rank ${parsedCustomRank.toLocaleString("en-IN")}`
                  : `your predicted rank (${prediction.rankBand})`}
              </span>{" "}
              for{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                {CATEGORY_OPTIONS.find((c) => c.value === category)?.label} •{" "}
                {gender === "BOYS" ? "Boys / General" : "Girls"}
              </span>
              .
            </p>
          </div>

          {/* Optional direct rank override */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-medium text-[var(--ink-secondary)]">
              Test Exact Rank:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={250000}
                placeholder={`~${estMidRank.toLocaleString("en-IN")}`}
                value={customRankDraft}
                onChange={(e) => setCustomRankDraft(e.target.value)}
                className="w-28 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--ink-primary)] outline-none focus:border-[#4AA818]"
              />
              {customRankDraft && (
                <button
                  type="button"
                  onClick={() => setCustomRankDraft("")}
                  className="rounded-lg border border-[var(--border-rule)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-paper)]"
                >
                  Use predicted
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Prominent Category Caution Banner */}
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-amber-900">
              Caution: College eligibility depends totally on your Reservation Category
            </p>
            <p className="mt-0.5 text-amber-800">
              Last-rank cutoffs vary drastically across{" "}
              <strong>OC, EWS, BC-A to BC-E, SC-I to SC-III, and ST</strong>, as well as{" "}
              <strong>Boys vs. Girls</strong>, <strong>85% local/non-local quota</strong>, and
              counselling phase shifts. Always select your exact category below and verify with
              the official TGCHE web counselling seat matrix before locking options.
            </p>
          </div>
        </div>

        {/* Category, Gender, Branch & Search Controls */}
        <div className="mt-5 space-y-3 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Category:
              </span>
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#111315] text-white"
                        : "border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] p-0.5">
              {(["BOYS", "GIRLS"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    gender === g
                      ? "bg-[#4AA818] text-white"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {g === "BOYS" ? "Boys" : "Girls"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Branch:
              </span>
              {[
                { value: "ALL" as const, label: "All Branches" },
                { value: "CSE_AI" as const, label: "CSE / AI & ML" },
                { value: "ECE_EEE" as const, label: "ECE / EEE" },
                { value: "CORE" as const, label: "Mech / Civil / Aero" },
              ].map((b) => (
                <button
                  key={b.value}
                  type="button"
                  onClick={() => setBranchFilter(b.value)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    branchFilter === b.value
                      ? "bg-[#EDFBE2] font-semibold text-[#267309] ring-1 ring-[#6AD23A]"
                      : "border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]" />
              <input
                type="text"
                placeholder="Search college, code (CBIT), or city..."
                value={collegeSearch}
                onChange={(e) => setCollegeSearch(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[#4AA818]"
              />
            </div>
          </div>
        </div>

        {/* Matching Colleges List */}
        <div className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
            <span>
              Found{" "}
              <strong className="text-[var(--ink-primary)]">
                {matchedColleges.length}
              </strong>{" "}
              matching college-branch options
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                High Chance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Target
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                Stretch
              </span>
            </div>
          </div>

          {matchedColleges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-rule)] bg-[var(--bg-paper)] p-8 text-center">
              <Building2 className="mx-auto h-7 w-7 text-[var(--ink-secondary)]" />
              <p className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
                No colleges matched in this filter
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Try switching branch to &ldquo;All Branches&rdquo;, clearing the search box, or
                entering a higher expected score / custom rank.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {matchedColleges.map((item) => {
                const badgeClasses =
                  item.chance === "High Chance"
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : item.chance === "Target"
                      ? "bg-amber-50 text-amber-800 ring-amber-200"
                      : "bg-sky-50 text-sky-700 ring-sky-200";

                return (
                  <div
                    key={`${item.inst}-${item.branch}`}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4 transition-colors hover:border-[#6AD23A]/60"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#111315] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                            {item.inst}
                          </span>
                          <span className="rounded-md border border-[var(--border-rule)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                            {item.type}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-secondary)]">
                            <MapPin className="h-3 w-3" />
                            {item.place}
                          </span>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badgeClasses}`}
                        >
                          {item.chance}
                        </span>
                      </div>

                      <h3 className="mt-2 text-sm font-bold leading-snug text-[var(--ink-primary)]">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {item.branch}
                        </span>{" "}
                        • {item.branchName}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-rule)] pt-2.5 text-xs">
                      <span className="text-[var(--ink-secondary)]">
                        2025 Last Rank ({CATEGORY_OPTIONS.find((c) => c.value === category)?.label}{" "}
                        {gender === "BOYS" ? "Boys" : "Girls"})
                      </span>
                      <span className="font-mono font-bold text-[var(--ink-primary)]">
                        {item.closingRank.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
