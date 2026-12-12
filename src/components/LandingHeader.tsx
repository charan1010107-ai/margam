"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { MargamMark } from "@/components/MargiIllustrations";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { ThemeToggle } from "@/components/ThemeToggle";

interface LandingHeaderProps {
  locale: Locale;
  dict: Dictionary;
  isSignedIn: boolean;
  onLocaleChange: (next: Locale) => void;
}

export function LandingHeader({
  locale,
  dict,
  isSignedIn,
  onLocaleChange,
}: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const authHref = isSignedIn ? "/dashboard" : "/login";
  const authLabel = isSignedIn ? dict.nav.openDashboard : dict.nav.signIn;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-rule)] bg-[var(--bg-paper)]">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3 px-[18px] py-3 sm:px-6">
        {/* Brand mark + wordmark with continuous green pencil underline */}
        <Link
          href="/"
          className="group inline-flex min-h-[44px] items-center gap-2.5 text-[var(--ink-primary)]"
        >
          <MargamMark className="h-9 w-9 shrink-0" />
          <span className="relative font-serif text-xl font-semibold tracking-tight">
            {dict.brand.name}
            <svg
              aria-hidden="true"
              viewBox="0 0 88 8"
              fill="none"
              className="absolute -bottom-1.5 left-0 h-2 w-full"
            >
              <path
                d="M2 5.5C24 2.5 58 2 86 4.5"
                stroke="var(--pencil-line)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 md:flex"
        >
          <a
            href="#how-it-works"
            className="text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {dict.nav.howItWorks}
          </a>
          <a
            href="#preview"
            className="text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {dict.nav.practice}
          </a>
          <a
            href="#faq"
            className="text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {dict.nav.faq}
          </a>
        </nav>

        {/* Desktop controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <LocaleSwitch
            locale={locale}
            labels={dict.locale}
            onChange={onLocaleChange}
          />
          <ThemeToggle labels={dict.theme} />
          <Link
            href={authHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-forest)]"
          >
            {authLabel}
          </Link>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle labels={dict.theme} />
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? dict.nav.menuClose : dict.nav.menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible mobile drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--border-rule)] bg-[var(--bg-surface)] px-[18px] py-4 md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center text-base font-medium text-[var(--ink-primary)]"
            >
              {dict.nav.howItWorks}
            </a>
            <a
              href="#preview"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center text-base font-medium text-[var(--ink-primary)]"
            >
              {dict.nav.practice}
            </a>
            <a
              href="#faq"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center text-base font-medium text-[var(--ink-primary)]"
            >
              {dict.nav.faq}
            </a>
          </nav>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
            <LocaleSwitch
              locale={locale}
              labels={dict.locale}
              onChange={(next) => {
                onLocaleChange(next);
                setMenuOpen(false);
              }}
            />
            <Link
              href={authHref}
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
            >
              {authLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
