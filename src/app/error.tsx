"use client";

import Link from "next/link";
import { useEffect } from "react";
import { getDictionary } from "@/lib/i18n";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const dict = getDictionary("en");

  useEffect(() => {
    // Log error digest only without personal data
    if (error.digest) {
      console.error("Margam error digest:", error.digest);
    }
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-paper)] px-[18px] text-center">
      <h1 className="text-3xl font-semibold text-[var(--ink-primary)]">
        {dict.errors.errorTitle}
      </h1>
      <p className="mt-3 max-w-md text-base text-[var(--ink-secondary)]">
        {dict.errors.errorBody}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
        >
          {dict.errors.errorRetry}
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)]"
        >
          {dict.errors.notFoundCta}
        </Link>
      </div>
    </main>
  );
}
