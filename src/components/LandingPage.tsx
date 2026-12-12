"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Languages,
  ShieldCheck,
  Sparkles,
  BookOpenCheck,
} from "lucide-react";
import { getDictionary, type Locale } from "@/lib/i18n";
import { LandingHeader } from "@/components/LandingHeader";
import { CursiveMargamLogo } from "@/components/CursiveMargamLogo";
import { MargamIntroReveal } from "@/components/MargamIntroReveal";
import {
  HeroPreview,
  type PublicPreviewQuestion,
} from "@/components/HeroPreview";
import { FeatureJourney } from "@/components/FeatureJourney";
import { FeatureLoginModal } from "@/components/FeatureLoginModal";
import { MargiSleepingCat } from "@/components/MargiIllustrations";

interface LandingPageProps {
  initialLocale: Locale;
  initialQuestions: PublicPreviewQuestion[];
  initialMode: "questions" | "planner";
  isSignedIn: boolean;
}

export function LandingPage({
  initialLocale,
  initialQuestions,
  initialMode,
  isSignedIn,
}: LandingPageProps) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [questions, setQuestions] =
    useState<PublicPreviewQuestion[]>(initialQuestions);
  const [mode, setMode] = useState<"questions" | "planner">(initialMode);

  const [modalState, setModalState] = useState<{
    open: boolean;
    title: string;
    returnTo: string;
  }>({ open: false, title: "Margam", returnTo: "/dashboard" });

  const dict = getDictionary(locale);
  const isTe = locale === "te";

  const handleLocaleChange = async (next: Locale) => {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      document.cookie = `margam_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore cookie write failure
    }

    try {
      const res = await fetch(`/api/preview-questions?locale=${next}`);
      if (res.ok) {
        const data = (await res.json()) as {
          mode: "questions" | "planner";
          questions: PublicPreviewQuestion[];
        };
        setMode(data.mode);
        setQuestions(data.questions);
      }
    } catch {
      // Keep current questions if offline
    }
  };

  const handleOpenFeature = (title: string, href: string) => {
    if (isSignedIn) {
      router.push(href);
      return;
    }
    setModalState({ open: true, title, returnTo: href });
  };

  return (
    <div lang={locale} className="min-h-screen bg-[var(--bg-paper)]">
      <MargamIntroReveal />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--accent-forest)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--accent-on-forest)]"
      >
        {dict.nav.skipToContent}
      </a>

      <LandingHeader
        locale={locale}
        dict={dict}
        isSignedIn={isSignedIn}
        onLocaleChange={handleLocaleChange}
      />

      <main id="main-content">
        {/* SuperTutor-inspired Deep Navy Hero Band (White & Blue palette, zero purple) */}
        <section
          aria-labelledby="hero-headline"
          className="bg-[#0B1320] text-[#F1F5F9]"
        >
          <div className="mx-auto grid max-w-[1160px] items-start gap-10 px-[18px] py-12 sm:px-6 sm:py-16 lg:grid-cols-[48fr_52fr] lg:gap-12 lg:py-20">
            <div className="pt-1 lg:pt-3">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#1E3A5F] bg-[#111C2E] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#F4B740]"
                />
                {dict.hero.eyebrow}
              </p>

              {/* Cursive connected "Margam." with gold medal fullstop */}
              <div className="mt-4">
                <CursiveMargamLogo strokeColor="#60A5FA" />
                <p className="mt-1 text-xs font-medium tracking-wide text-[#94A3B8]">
                  {isTe
                    ? "మార్గం అంటే దారి — మీ EAPCET అభ్యాస మార్గం."
                    : "Margam means the way — your calm path to EAPCET."}
                </p>
              </div>

              <h1
                id="hero-headline"
                className="mt-4 text-4xl font-semibold leading-[1.12] text-white sm:text-5xl"
              >
                {dict.hero.headlineBefore}
                <span className="relative inline-block">
                  {dict.hero.headlineHighlight}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 92 12"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1.5 left-0 h-3 w-full"
                  >
                    <path
                      d="M2 8.5C28 3.5 64 3 90 7.5"
                      stroke="#F4B740"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                {dict.hero.headlineAfter}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
                {dict.hero.body}
              </p>

              <ul className="mt-5 space-y-2 text-sm text-[#CBD5E1]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                  <span>
                    {isTe
                      ? "గణితం, భౌతిక & రసాయన శాస్త్రం — ఇంగ్లీష్ మరియు తెలుగులో"
                      : "Maths, Physics & Chemistry in English & Telugu"}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                  <span>
                    {isTe
                      ? "ప్రతిరోజూ ఒక్క ప్రశ్నతో నిజమైన IST స్ట్రీక్"
                      : "Daily Question of the Day & IST streak tracking"}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                  <span>
                    {isTe
                      ? "ప్రకటనలు లేవు, ప్రైవేట్ విద్యార్థి ప్రొఫైల్‌లు"
                      : "Zero ads, private by default, teacher-reviewed"}
                  </span>
                </li>
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={isSignedIn ? "/onboarding" : "/signup"}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#60A5FA] px-6 py-3 text-base font-semibold text-[#0B1320] transition-colors hover:bg-[#93C5FD]"
                >
                  <span>{dict.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <a
                  href="#preview"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#334155] bg-[#111C2E] px-5 py-3 text-base font-medium text-[#F1F5F9] transition-colors hover:border-[#60A5FA]"
                >
                  {mode === "questions"
                    ? dict.hero.secondaryCtaQuestion
                    : dict.hero.secondaryCtaPlanner}
                </a>
              </div>
            </div>

            {/* Right: Margi leaning over white notebook preview */}
            <div className="text-[var(--ink-primary)]">
              <HeroPreview
                locale={locale}
                dict={dict}
                questions={questions}
                mode={mode}
              />
            </div>
          </div>
        </section>

        {/* Factual Trust Strip */}
        <div className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] py-4">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-center gap-x-8 gap-y-2 px-[18px] text-xs font-medium text-[var(--ink-secondary)] sm:px-6">
            <span>AP &amp; TG EAPCET Pilot</span>
            <span>•</span>
            <span>English &amp; తెలుగు</span>
            <span>•</span>
            <span>Standalone PostgreSQL Privacy</span>
            <span>•</span>
            <span>Source-Verified Opportunities</span>
          </div>
        </div>

        {/* 4-Step Journey + Interactive Tabbed App Showcase */}
        <FeatureJourney locale={locale} onOpenFeature={handleOpenFeature} />

        {/* Dark Navy "Why Students Choose Margam" Band (zero purple) */}
        <section
          aria-labelledby="why-heading"
          className="bg-[#0B1320] py-14 text-[#F1F5F9] sm:py-16"
        >
          <div className="mx-auto max-w-[1160px] px-[18px] sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
                Built for calm focus
              </p>
              <h2
                id="why-heading"
                className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl"
              >
                Why students choose Margam
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  Icon: Languages,
                  title: "Bilingual by design",
                  desc: "Switch between English and తెలుగు anytime with reviewed academic terminology.",
                },
                {
                  Icon: BookOpenCheck,
                  title: "Honest exam rules",
                  desc: "Full mocks only open when official blueprints and unique questions exist.",
                },
                {
                  Icon: ShieldCheck,
                  title: "Private by default",
                  desc: "No ads, no public profiles, and verified guardian approval for minors.",
                },
                {
                  Icon: Sparkles,
                  title: "Margi by your side",
                  desc: "Voice-optional companion with captions and authorized data-backed tips.",
                },
              ].map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-[#1E293B] bg-[#111C2E] p-6"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#17253B] text-[#60A5FA]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Accessible FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto max-w-[900px] scroll-mt-24 px-[18px] py-14 sm:px-6 sm:py-16"
        >
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
              {dict.faq.eyebrow}
            </p>
            <h2
              id="faq-heading"
              className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl"
            >
              {dict.faq.title}
            </h2>
          </div>

          <div className="mt-8 divide-y divide-[var(--border-rule)] rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-5 sm:px-7">
            {dict.faq.items.map((item, idx) => (
              <details key={idx} className="margam-details py-1">
                <summary className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 py-3 text-base font-semibold text-[var(--ink-primary)]">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="margam-chevron h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pb-4 pr-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Closing Band with Margi asleep on books */}
        <section
          aria-labelledby="closing-heading"
          className="border-t border-[var(--border-rule)] bg-[var(--bg-surface)] py-14 text-center sm:py-16"
        >
          <div className="mx-auto flex max-w-xl flex-col items-center px-[18px]">
            <MargiSleepingCat alt={dict.closing.margiSleepAlt} />
            <h2
              id="closing-heading"
              className="mt-4 font-serif text-3xl font-semibold text-[var(--ink-primary)]"
            >
              {dict.closing.title}
            </h2>
            <p className="mt-2 text-base text-[var(--ink-secondary)]">
              {dict.closing.subtitle}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={isSignedIn ? "/dashboard" : "/signup"}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-6 py-3 text-base font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
              >
                {isSignedIn ? dict.nav.openDashboard : dict.closing.cta}
              </Link>
              {!isSignedIn && (
                <Link
                  href="/login"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-5 py-3 text-base font-medium text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                >
                  {dict.nav.signIn}
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Deep Navy Footer */}
      <footer className="bg-[#0B1320] py-10 text-[#CBD5E1]">
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-6 px-[18px] text-sm sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-serif text-lg font-semibold text-white">
              {dict.brand.name}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">{dict.footer.note}</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {dict.footer.copyright}
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-6 text-sm"
          >
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center text-[#CBD5E1] hover:text-white"
            >
              {dict.footer.privacy}
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center text-[#CBD5E1] hover:text-white"
            >
              {dict.footer.terms}
            </Link>
            <Link
              href="/support"
              className="inline-flex min-h-[44px] items-center text-[#CBD5E1] hover:text-white"
            >
              {dict.footer.support}
            </Link>
          </nav>
        </div>
      </footer>

      <FeatureLoginModal
        open={modalState.open}
        featureTitle={modalState.title}
        returnTo={modalState.returnTo}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
