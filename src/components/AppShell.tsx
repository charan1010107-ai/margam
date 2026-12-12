"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  Layers,
  PlaySquare,
  Award,
  Compass,
  Settings,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { MargamMark } from "@/components/MargiIllustrations";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AppShellProps {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}

export function AppShell({ locale, dict, children }: AppShellProps) {
  const pathname = usePathname();

  const desktopItems = [
    { href: "/dashboard", label: dict.shell.desktopNav.dashboard, Icon: Home },
    { href: "/tests", label: dict.shell.desktopNav.tests, Icon: FileText },
    {
      href: "/flashcards",
      label: dict.shell.desktopNav.flashcards,
      Icon: Layers,
    },
    {
      href: "/playlists",
      label: dict.shell.desktopNav.playlists,
      Icon: PlaySquare,
    },
    {
      href: "/scholarships",
      label: dict.shell.desktopNav.scholarships,
      Icon: Award,
    },
    { href: "/explore", label: dict.shell.desktopNav.explore, Icon: Compass },
    {
      href: "/settings",
      label: dict.shell.desktopNav.settings,
      Icon: Settings,
    },
  ];

  const mobileTabs = [
    { href: "/dashboard", label: dict.shell.mobileTabs.home, Icon: Home },
    { href: "/tests", label: dict.shell.mobileTabs.tests, Icon: FileText },
    { href: "/flashcards", label: dict.shell.mobileTabs.cards, Icon: Layers },
    {
      href: "/playlists",
      label: dict.shell.mobileTabs.videos,
      Icon: PlaySquare,
    },
    { href: "/explore", label: dict.shell.mobileTabs.explore, Icon: Compass },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const showExploreBanner =
    pathname === "/explore" || pathname === "/scholarships";

  return (
    <div
      lang={locale}
      className="min-h-screen bg-[var(--bg-paper)] pb-20 md:pb-0"
    >
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-6 md:flex md:flex-col md:justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 px-2 text-[var(--ink-primary)]"
            >
              <MargamMark className="h-9 w-9" />
              <span className="font-serif text-xl font-semibold">
                {dict.brand.name}
              </span>
            </Link>

            <nav aria-label="App navigation" className="mt-7 space-y-1.5">
              {desktopItems.map(({ href, label, Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                      active
                        ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-rule)] pt-4">
            <ThemeToggle labels={dict.theme} />
          </div>
        </aside>

        {/* Main workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="flex items-center justify-between border-b border-[var(--border-rule)] bg-[var(--bg-surface)] px-[18px] py-2.5 md:hidden">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink-primary)]"
            >
              <MargamMark className="h-8 w-8" />
              <span className="font-serif text-lg font-semibold">
                {dict.brand.name}
              </span>
            </Link>
            <ThemeToggle labels={dict.theme} />
          </header>

          <main className="mx-auto w-full max-w-[1200px] flex-1 px-[18px] py-6 sm:px-8 sm:py-8">
            {/* Explore sub-navigation exposing both Scholarships and Events & Workshops */}
            {showExploreBanner && (
              <div
                role="navigation"
                aria-label="Explore sections"
                className="mb-6 flex flex-wrap gap-2 border-b border-[var(--border-rule)] pb-4"
              >
                <Link
                  href="/scholarships"
                  aria-current={
                    pathname === "/scholarships" ? "page" : undefined
                  }
                  className={`inline-flex min-h-[44px] items-center rounded-xl border px-4 py-2 text-sm font-semibold ${
                    pathname === "/scholarships"
                      ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                      : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  }`}
                >
                  {dict.shell.exploreBanner.scholarshipsShortcut}
                </Link>
                <Link
                  href="/explore"
                  aria-current={pathname === "/explore" ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-xl border px-4 py-2 text-sm font-semibold ${
                    pathname === "/explore"
                      ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                      : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                  }`}
                >
                  {dict.shell.exploreBanner.eventsShortcut}
                </Link>
              </div>
            )}

            {/* Direct scholarships shortcut on Home (/dashboard) */}
            {pathname === "/dashboard" && (
              <div className="mb-6 flex justify-end">
                <Link
                  href="/scholarships"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                >
                  <Award className="h-4 w-4 text-[var(--accent-forest)]" aria-hidden="true" />
                  <span>{dict.shell.exploreBanner.scholarshipsShortcut}</span>
                </Link>
              </div>
            )}

            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile tabs"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-rule)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileTabs.map(({ href, label, Icon }) => {
            const active =
              isActive(href) ||
              (href === "/explore" && pathname === "/scholarships");
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium ${
                  active
                    ? "text-[var(--accent-forest)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
