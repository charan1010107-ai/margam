"use client";

import { useState } from "react";
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  Clock,
  Compass,
  Flag,
  Layers,
  PlaySquare,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiSpeakingSvg } from "@/components/MargiSpeakingSvg";

interface FeatureJourneyProps {
  locale: Locale;
  onOpenFeature: (title: string, href: string) => void;
}

type FeatureKey =
  | "daily"
  | "tests"
  | "flashcards"
  | "playlists"
  | "scholarships"
  | "explore";

export function FeatureJourney({ locale, onOpenFeature }: FeatureJourneyProps) {
  const [activeTab, setActiveTab] = useState<FeatureKey>("daily");
  const [cardFlipped, setCardFlipped] = useState(false);

  const isTe = locale === "te";

  const tabs: Array<{
    key: FeatureKey;
    label: string;
    href: string;
    Icon: typeof Calendar;
  }> = [
    {
      key: "daily",
      label: isTe ? "రోజువారీ అభ్యాసం" : "Daily Practice",
      href: "/dashboard",
      Icon: Calendar,
    },
    {
      key: "tests",
      label: isTe ? "సమయ పరీక్షలు" : "Timed Tests",
      href: "/tests",
      Icon: Clock,
    },
    {
      key: "flashcards",
      label: isTe ? "ఫ్లాష్‌కార్డులు" : "Flashcards",
      href: "/flashcards",
      Icon: Layers,
    },
    {
      key: "playlists",
      label: isTe ? "వీడియోలు" : "Topic Playlists",
      href: "/playlists",
      Icon: PlaySquare,
    },
    {
      key: "scholarships",
      label: isTe ? "స్కాలర్‌షిప్‌లు" : "Scholarships",
      href: "/scholarships",
      Icon: Award,
    },
    {
      key: "explore",
      label: isTe ? "వర్క్‌షాప్‌లు" : "Events & Workshops",
      href: "/explore",
      Icon: Compass,
    },
  ];

  const activeMeta = tabs.find((t) => t.key === activeTab) ?? tabs[0]!;

  return (
    <div id="how-it-works" className="scroll-mt-24">
      {/* Section 1: 4-Step Student Journey (SuperTutor-inspired horizontal steps) */}
      <section
        aria-labelledby="steps-heading"
        className="mx-auto max-w-[1160px] px-[18px] py-14 sm:px-6 sm:py-16"
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            {isTe ? "ఎలా పనిచేస్తుంది" : "How Margam works"}
          </p>
          <h2
            id="steps-heading"
            className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl"
          >
            {isTe
              ? "సైన్-అప్ నుండి రోజువారీ పట్టు వరకు 4 అడుగులు"
              : "From sign-up to daily clarity in 4 steps"}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-base text-[var(--ink-secondary)]">
            {isTe
              ? "మార్గి మీకు ప్రతి అడుగులో తోడుగా ఉంటుంది—ఒత్తిడి లేని క్రమబద్ధమైన అభ్యాసం."
              : "Margi walks beside you through one calm step at a time."}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: "01",
              title: isTe ? "పరీక్ష & భాష ఎంచుకోండి" : "Pick Exam & Language",
              desc: isTe
                ? "AP, TG లేదా రెండూ; ఇంగ్లీష్ లేదా తెలుగులో మీ లక్ష్యాన్ని సెట్ చేయండి."
                : "Choose AP, TG, or both, plus your daily subjects and English or తెలుగు.",
            },
            {
              num: "02",
              title: isTe ? "రోజుకో ప్రశ్న సాధన" : "Practise One Question Daily",
              desc: isTe
                ? "ఎంచుకున్న ప్రతి సబ్జెక్టుకు రోజువారీ ప్రశ్న మరియు నిజమైన IST స్ట్రీక్."
                : "Question of the Day per chosen subject with honest IST streak tracking.",
            },
            {
              num: "03",
              title: isTe ? "సమయ పరీక్షలు రాయండి" : "Take Timed Tests",
              desc: isTe
                ? "సర్వర్ సమయంతో మాక్‌లు, ప్యాలెట్ మరియు తక్షణ లోతైన విశ్లేషణ."
                : "Server-timed drills with numbered palette, autosave, and topic breakdown.",
            },
            {
              num: "04",
              title: isTe ? "పునశ్చరణ & అవకాశాలు" : "Revise & Discover",
              desc: isTe
                ? "FSRS ఫ్లాష్‌కార్డులు, పాఠాలు, స్కాలర్‌షిప్‌లు మరియు వర్క్‌షాప్‌లు."
                : "FSRS flashcards, curated playlists, verified scholarships, and workshops.",
            },
          ].map((step) => (
            <div
              key={step.num}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5 shadow-xs"
            >
              <div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] font-mono text-xs font-bold text-[var(--accent-forest)]">
                  {step.num}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-[var(--ink-primary)]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: "A quick look inside Margam" — Interactive Feature Glimpse Showcase */}
      <section
        aria-labelledby="inside-heading"
        className="border-t border-[var(--border-rule)] bg-[var(--bg-surface)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1160px] px-[18px] sm:px-6">
          <div className="flex flex-col items-center text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
              {isTe ? "యాప్ లోపల ఒక చూపు" : "Inside the notebook"}
            </p>
            <h2
              id="inside-heading"
              className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl"
            >
              {isTe
                ? "ప్రతి ఫీచర్‌ను ఇక్కడ చూడండి — క్లిక్ చేసి తెరవండి"
                : "A quick look inside Margam"}
            </h2>
            <p className="mt-2 max-w-xl text-base text-[var(--ink-secondary)]">
              {isTe
                ? "ట్యాబ్‌లను మార్చి ప్రతి ఫీచర్ ప్రివ్యూ చూడండి. తెరవడానికి క్లిక్ చేయండి."
                : "Preview every tool below. Click any feature action to sign in and jump straight in."}
            </p>
          </div>

          {/* Pill Tab Bar */}
          <div
            role="tablist"
            aria-label="Margam features"
            className="mt-8 flex flex-wrap justify-center gap-2"
          >
            {tabs.map(({ key, label, Icon }) => {
              const selected = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    selected
                      ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Feature Glimpse Frame */}
          <div className="mt-8 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-paper)] p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-rule)] pb-4">
              <div className="flex items-center gap-3">
                <MargiSpeakingSvg
                  pose="encouragement"
                  isPlaying={false}
                  caption="Margi presenting feature glimpse"
                  className="h-auto w-12 shrink-0"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                    Interactive glimpse
                  </p>
                  <h3 className="text-xl font-semibold text-[var(--ink-primary)]">
                    {activeMeta.label}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenFeature(activeMeta.label, activeMeta.href)
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
              >
                <span>Open {activeMeta.label}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6">
              {activeTab === "daily" && (
                <div className="grid gap-6 md:grid-cols-[240px_1fr]">
                  <div className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
                    <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                      Sample Streak
                    </p>
                    <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[var(--accent-forest)]">
                      4 days
                    </p>
                    <div className="mt-3 flex gap-1.5" aria-hidden="true">
                      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                        <span
                          key={i}
                          className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${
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
                  <div className="space-y-3">
                    <p className="text-sm text-[var(--ink-secondary)]">
                      One reviewed Question of the Day per chosen subject,
                      graded on the server with locked first attempts and
                      unscored retries.
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium">
                        <Check className="h-3.5 w-3.5 text-[var(--accent-forest)]" aria-hidden="true" />
                        Maths • Matrices
                      </span>
                      <span className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1.5">
                        Physics • Kinematics
                      </span>
                      <span className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1.5">
                        Chemistry • Atomic Structure
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "tests" && (
                <div className="flex flex-wrap items-center justify-between gap-6">
                  <div className="max-w-lg space-y-2">
                    <p className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-sm font-semibold tabular-nums">
                      <Clock className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
                      02:59:42 remaining (preview)
                    </p>
                    <p className="text-sm text-[var(--ink-secondary)]">
                      Server-enforced deadlines, reload time recovery,
                      revision-checked autosave, and topic accuracy breakdowns.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 text-xs">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-forest)] font-semibold text-[var(--accent-on-forest)]">
                      1
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-marigold)] font-semibold text-[var(--accent-marigold-ink)]">
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-rule)] text-[var(--ink-muted)]">
                      3
                    </span>
                  </div>
                </div>
              )}

              {activeTab === "flashcards" && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                      Physics • Units &amp; Dimensions
                    </p>
                    <p className="mt-1 text-base font-medium text-[var(--ink-primary)]">
                      What is the dimensional formula of Planck&apos;s constant h?
                    </p>
                    {cardFlipped && (
                      <p className="mt-2 font-mono text-base font-semibold text-[var(--accent-forest)]">
                        [M L² T⁻¹]
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCardFlipped((v) => !v)}
                    className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    {cardFlipped ? "Hide answer" : "Reveal answer"}
                  </button>
                </div>
              )}

              {activeTab === "playlists" && (
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Curated English &amp; Telugu teacher playlists mapped directly
                  to EAPCET chapters. Official YouTube players load only when you
                  click to watch—never autoplaying.
                </p>
              )}

              {activeTab === "scholarships" && (
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  State and national scholarship tracker with clear eligibility
                  summaries, required document checklists, IST deadlines, and
                  direct official application links.
                </p>
              )}

              {activeTab === "explore" && (
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Discover robotics, coding, arts, sports, and entrepreneurship
                  workshops across AP &amp; TG or online—ranked by your selected
                  interests with one-click `.ics` calendar export.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
