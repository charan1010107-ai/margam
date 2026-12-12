"use client";

import type { Dictionary, Locale } from "@/lib/i18n";

interface LocaleSwitchProps {
  locale: Locale;
  labels: Dictionary["locale"];
  onChange: (next: Locale) => void;
}

export function LocaleSwitch({ locale, labels, onChange }: LocaleSwitchProps) {
  return (
    <div
      role="group"
      aria-label={labels.switchLabel}
      className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange("en")}
        aria-pressed={locale === "en"}
        className={`min-h-[38px] rounded-[10px] px-2.5 text-sm font-medium transition-colors ${
          locale === "en"
            ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        }`}
      >
        {labels.en}
      </button>
      <button
        type="button"
        onClick={() => onChange("te")}
        aria-pressed={locale === "te"}
        lang="te"
        className={`min-h-[38px] rounded-[10px] px-2.5 text-sm font-medium transition-colors ${
          locale === "te"
            ? "bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        }`}
      >
        {labels.te}
      </button>
    </div>
  );
}
