"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiVoicePlayer } from "@/components/MargiVoicePlayer";

interface AskMargiPanelProps {
  locale: Locale;
  suppressed?: boolean;
}

interface AskResponse {
  reply: string;
  actionLabel: string | null;
  actionHref: string | null;
  citation: {
    sourceTitle: string;
    officialNoticePage: string;
    verifiedAt: string;
  } | null;
}

const QUICK_QUESTIONS_EN = [
  "What should I study next?",
  "What is my streak?",
  "Why did I get this wrong?",
  "What is due?",
  "When is my exam?",
  "Find workshops I like",
];

const QUICK_QUESTIONS_TE = [
  "తర్వాత ఏమి చదవాలి?",
  "నా స్ట్రీక్ ఎంత?",
  "ఇది ఎందుకు తప్పు అయింది?",
  "బాకీ ఉన్న కార్డులు ఏవి?",
  "నా పరీక్ష ఎప్పుడు?",
  "నాకు నచ్చే వర్క్‌షాప్‌లు చూపించు",
];

export function AskMargiPanel({
  locale,
  suppressed = false,
}: AskMargiPanelProps) {
  const [answer, setAnswer] = useState<AskResponse | null>(null);
  const [loading, setLoading] = useState(false);

  if (suppressed) return null;

  const prompts = locale === "te" ? QUICK_QUESTIONS_TE : QUICK_QUESTIONS_EN;

  const ask = async (question: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/margi/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, locale }),
      });
      if (res.ok) {
        const data = (await res.json()) as AskResponse;
        setAnswer(data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Ask Margi"
      className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex items-center gap-2">
        <MessageCircle
          className="h-4 w-4 text-[var(--accent-forest)]"
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">
          {locale === "te" ? "మార్గిని అడగండి" : "Ask Margi"}
        </h2>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => ask(p)}
            className="min-h-[38px] rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
          >
            {p}
          </button>
        ))}
      </div>

      {answer && (
        <div className="mt-4 space-y-3">
          <MargiVoicePlayer
            text={answer.reply}
            locale={locale}
            pose="encouragement"
          />
          {answer.actionHref && answer.actionLabel && (
            <Link
              href={answer.actionHref}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--border-strong)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-forest)] hover:border-[var(--accent-forest)]"
            >
              {answer.actionLabel} →
            </Link>
          )}
          {answer.citation && (
            <p className="text-xs text-[var(--ink-muted)]">
              Source: {answer.citation.sourceTitle} (checked{" "}
              {answer.citation.verifiedAt})
            </p>
          )}
        </div>
      )}
    </section>
  );
}
