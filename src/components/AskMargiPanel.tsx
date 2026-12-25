"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiVoicePlayer } from "@/components/MargiVoicePlayer";
import { MathText } from "@/components/MathText";

interface AskMargiPanelProps {
  locale: Locale;
  suppressed?: boolean;
  questionId?: string;
  selectedOptionId?: string;
}

interface AskResponse {
  reply: string;
  provider?: "groq" | "gemini";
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
  questionId,
  selectedOptionId,
}: AskMargiPanelProps) {
  const [answer, setAnswer] = useState<AskResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");

  if (suppressed) return null;

  const prompts = questionId
    ? [
        locale === "te"
          ? "ఈ ప్రశ్నను వివరంగా వివరించండి"
          : "Explain this question in detail",
        ...(locale === "te" ? QUICK_QUESTIONS_TE : QUICK_QUESTIONS_EN),
      ]
    : locale === "te"
      ? QUICK_QUESTIONS_TE
      : QUICK_QUESTIONS_EN;

  const ask = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await fetch("/api/margi/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          locale,
          ...(questionId ? { questionId } : {}),
          ...(selectedOptionId ? { selectedOptionId } : {}),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as AskResponse;
        setAnswer(data);
        setCustomPrompt("");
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

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(customPrompt);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder={
            locale === "te"
              ? "ఈ ప్రశ్న గురించి అడగండి…"
              : "Ask about this question, formula, or concept…"
          }
          aria-label="Ask Margi"
          className="min-h-[38px] flex-1 rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[#111315]"
        />
        <button
          type="submit"
          disabled={loading || !customPrompt.trim()}
          aria-label="Send question to Margi"
          className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#111315] px-3.5 text-xs font-semibold text-white disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {loading && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#2E740E]">
          <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
          <span>Thinking…</span>
        </p>
      )}

      {answer && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3.5">
          {answer.reply.includes("$") && (
            <div className="whitespace-pre-line text-xs leading-relaxed text-[var(--ink-primary)]">
              <MathText text={answer.reply} />
            </div>
          )}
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
