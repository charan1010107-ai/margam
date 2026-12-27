"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Volume2,
  VolumeX,
  Send,
  X,
  Sparkles,
  Square,
  MessageCircle,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiSpeakingSvg, type MargiPose } from "@/components/MargiSpeakingSvg";
import { MathText } from "@/components/MathText";

interface MargieCompanionProps {
  locale: Locale;
}

interface AskResponse {
  reply: string;
  actionLabel: string | null;
  actionHref: string | null;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\\\[([\s\S]*?)\\\]/g, "$1")
    .replace(/\\\(([\s\S]*?)\\\)/g, "$1")
    .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\\boxed\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1 over $2")
    .replace(/\\sqrt\{([^}]*)\}/g, "square root of $1")
    .replace(/\\(?:text|mathrm|mathbf|hat|vec|bar)\{([^}]*)\}/g, "$1")
    .replace(/\\times/g, " times ")
    .replace(/\\cdot/g, " dot ")
    .replace(/\\approx/g, " approximately ")
    .replace(/\\le/g, " less than or equal to ")
    .replace(/\\ge/g, " greater than or equal to ")
    .replace(/\\neq/g, " not equal to ")
    .replace(/\\(?:to|rightarrow)/g, " to ")
    .replace(/\^2\b/g, " squared ")
    .replace(/\^3\b/g, " cubed ")
    .replace(/\^\{([^}]*)\}/g, " to the power of $1 ")
    .replace(/_\{?(\w+)\}?/g, " $1")
    .replace(/\\[,;! ]/g, " ")
    .replace(/[{}\\]/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|\n)\s*[-*•]\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function getContextualGreeting(pathname: string, locale: Locale): string {
  if (locale === "te") {
    if (pathname.startsWith("/flashcards")) {
      return "హాయ్! నేను మార్గీ 🐾 కార్డ్‌ని తిప్పడానికి Space నొక్కండి. ఏదైనా ఫార్ములా అర్థం కాకపోతే నన్ను అడగండి!";
    }
    if (pathname.startsWith("/tests")) {
      return "హాయ్! నేను మార్గీ 🐾 2025 & 2026 EAPCET షిఫ్ట్‌లు సిద్ధంగా ఉన్నాయి. ఏ చాప్టర్ ప్రాక్టీస్ చేద్దాం?";
    }
    if (pathname.startsWith("/rank-predictor")) {
      return "హాయ్! నేను మార్గీ 🐾 మీ లక్ష్య మార్కులు వేసి మీ అంచనా ర్యాంక్ చూడండి!";
    }
    if (pathname.startsWith("/playlists")) {
      return "హాయ్! నేను మార్గీ 🐾 వీడియో చూసిన తర్వాత ఫ్లాష్‌కార్డ్‌లతో రివైజ్ చేయండి!";
    }
    return "హాయ్! నేను మార్గీ 🐾 మీ EAPCET స్టడీ బడ్డీ. ఏదైనా సందేహం ఉంటే అడగండి!";
  }

  if (pathname.startsWith("/flashcards")) {
    return "Meow! I'm Margie 🐾 Tap any card or press Space to flip it in 3D. Ask me if a formula feels tricky!";
  }
  if (pathname.startsWith("/tests")) {
    return "Hey! I'm Margie 🐾 All 2025 & 2026 shifts are ready. Try turning on Time/Q to catch time-sinks!";
  }
  if (pathname.startsWith("/rank-predictor")) {
    return "Hi! I'm Margie 🐾 Slide your target score to preview your estimated EAPCET rank range!";
  }
  if (pathname.startsWith("/playlists")) {
    return "Hey! I'm Margie 🐾 Watch a quick concept video, then lock it in with chapter flashcards!";
  }
  if (pathname.startsWith("/scholarships") || pathname.startsWith("/explore")) {
    return "Hi! I'm Margie 🐾 Check out intermediate-friendly scholarships, olympiads, and workshops here!";
  }
  return "Hi! I'm Margie 🐾 Your EAPCET study companion. Tap me anytime to ask a doubt or hear a quick tip!";
}

const QUICK_PROMPTS_EN = [
  "What should I study next?",
  "What is my streak?",
  "What is due?",
  "When is my exam?",
];

const QUICK_PROMPTS_TE = [
  "తర్వాత ఏమి చదవాలి?",
  "నా స్ట్రీక్ ఎంత?",
  "బాకీ ఉన్న కార్డులు ఏవి?",
  "నా పరీక్ష ఎప్పుడు?",
];

export function MargieCompanion({ locale }: MargieCompanionProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [voiceOverride, setVoiceOverride] = useState<boolean | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [dismissedPath, setDismissedPath] = useState<string | null>(null);
  const [customReply, setCustomReply] = useState<{
    pathname: string;
    data: AskResponse;
  } | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const speakReqIdRef = useRef(0);

  const voiceEnabled =
    voiceOverride !== null
      ? voiceOverride
      : typeof window !== "undefined"
        ? (() => {
            try {
              return window.localStorage.getItem("margam.margie.voice") !== "off";
            } catch {
              return true;
            }
          })()
        : true;

  const message: AskResponse =
    customReply && customReply.pathname === pathname
      ? customReply.data
      : {
          reply: getContextualGreeting(pathname, locale),
          actionLabel: null,
          actionHref: null,
        };

  const showBubble = dismissedPath !== pathname;

  const stopSpeaking = useCallback(() => {
    speakReqIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      stopSpeaking();
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, [stopSpeaking]);

  const speakBrowserFallback = useCallback(
    (spoken: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = locale === "te" ? "te" : "en";
      const exactRegion = locale === "te" ? "te-IN" : "en-IN";
      const voice =
        voices.find(
          (v) => v.lang.toLowerCase() === exactRegion.toLowerCase()
        ) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ??
        null;

      const u = new SpeechSynthesisUtterance(spoken);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = exactRegion;
      }
      u.rate = 1.04;
      u.pitch = 1.12;
      u.onstart = () => setIsSpeaking(true);
      u.onend = () => setIsSpeaking(false);
      u.onerror = () => setIsSpeaking(false);
      utteranceRef.current = u;
      window.speechSynthesis.speak(u);
    },
    [locale]
  );

  const speakText = useCallback(
    async (rawText: string) => {
      stopSpeaking();
      const spoken = cleanTextForSpeech(rawText);
      if (!spoken) return;

      const reqId = speakReqIdRef.current;
      const cacheKey = `${locale}:${spoken}`;

      const playBlobUrl = (blobUrl: string) => {
        if (speakReqIdRef.current !== reqId) return;
        const audio = new Audio(blobUrl);
        audioRef.current = audio;
        audio.onplay = () => setIsSpeaking(true);
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => {
          setIsSpeaking(false);
          speakBrowserFallback(spoken);
        };
        void audio.play().catch(() => {
          setIsSpeaking(false);
          speakBrowserFallback(spoken);
        });
      };

      const cachedUrl = audioCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        playBlobUrl(cachedUrl);
        return;
      }

      try {
        const res = await fetch("/api/margie/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: spoken.slice(0, 600), locale }),
        });
        if (speakReqIdRef.current !== reqId) return;
        if (res.ok) {
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          audioCacheRef.current.set(cacheKey, blobUrl);
          playBlobUrl(blobUrl);
          return;
        }
      } catch {
        // fall back to browser speech synthesis
      }

      if (speakReqIdRef.current === reqId) {
        speakBrowserFallback(spoken);
      }
    },
    [locale, speakBrowserFallback, stopSpeaking]
  );

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceOverride(next);
    if (!next) stopSpeaking();
    try {
      window.localStorage.setItem("margam.margie.voice", next ? "on" : "off");
    } catch {
      // ignore
    }
  };

  const askMargie = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    stopSpeaking();
    try {
      const res = await fetch("/api/margi/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, locale }),
      });
      if (res.ok) {
        const data = (await res.json()) as AskResponse;
        setCustomReply({ pathname, data });
        setPrompt("");
        if (voiceEnabled) {
          speakText(data.reply);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const pose: MargiPose = useMemo(() => {
    if (loading) return "thinking";
    if (isSpeaking) return "speaking";
    if (open) return "listening";
    return "idle";
  }, [loading, isSpeaking, open]);

  const quickPrompts = locale === "te" ? QUICK_PROMPTS_TE : QUICK_PROMPTS_EN;

  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2.5 md:bottom-6 md:right-6">
      {/* Expanded Chat Drawer */}
      {open && (
        <section
          aria-label="Margie Cat Companion"
          className="pointer-events-auto fc-enter w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        >
          {/* Header with animated Margie */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-gradient-to-r from-[#edfbe2] via-[#f7fdf2] to-[#ffffff] px-4 py-3 dark:from-[#1f291c] dark:via-[#181a1d] dark:to-[#181a1d]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2e7d14]/20 bg-white/90 shadow-xs dark:bg-[#111315]">
                <MargiSpeakingSvg
                  pose={pose}
                  isPlaying={isSpeaking}
                  caption="Margie the study cat"
                  className="h-11 w-11"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-serif text-base font-semibold text-[var(--ink-primary)]">
                    Margie
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#8ce043] px-2 py-0.5 text-[10px] font-bold text-[#111315]">
                    {isSpeaking
                      ? "Speaking"
                      : loading
                        ? "Thinking..."
                        : "Online"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  {locale === "te"
                    ? "మీ EAPCET స్టడీ క్యాట్"
                    : "Your EAPCET study cat"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={voiceEnabled ? "Mute Margie voice" : "Unmute Margie voice"}
                title={voiceEnabled ? "Voice On" : "Voice Muted"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--accent-forest)]"
              >
                {voiceEnabled ? (
                  <Volume2 className="h-4 w-4 text-[var(--accent-forest)]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize Margie"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Speech Bubble Reply */}
          <div className="space-y-3 p-4">
            <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)]">
              <div className="max-h-[260px] overflow-y-auto pr-1">
                <MathText text={message.reply} />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-2">
                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1 rounded-full bg-[#fef2f2] px-2.5 py-1 text-[11px] font-semibold text-[#b9382c]"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>Stop voice</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => speakText(message.reply)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#edfbe2] px-2.5 py-1 text-[11px] font-semibold text-[#2e7d14] hover:bg-[#dcf7c8]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>
                      {locale === "te" ? "మాట్లాడించు" : "Speak aloud"}
                    </span>
                  </button>
                )}

                {message.actionHref && message.actionLabel && (
                  <Link
                    href={message.actionHref}
                    onClick={() => setOpen(false)}
                    className="text-xs font-semibold text-[var(--accent-forest)] hover:underline"
                  >
                    {message.actionLabel} →
                  </Link>
                )}
              </div>
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void askMargie(q)}
                  className="rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent-forest)] hover:text-[var(--accent-forest)]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askMargie(prompt);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  locale === "te"
                    ? "మార్గీని ఏదైనా అడగండి..."
                    : "Ask Margie anything..."
                }
                className="min-h-[38px] flex-1 rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-forest)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                aria-label="Send to Margie"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-forest)] text-[var(--accent-on-forest)] transition hover:bg-[var(--accent-forest-hover)] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Compact Mini Speech Tooltip when collapsed */}
      {!open && showBubble && (
        <div className="pointer-events-auto hidden max-w-[230px] items-start gap-2 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)]/95 px-3 py-2 text-[11px] text-[var(--ink-secondary)] shadow-md backdrop-blur-sm sm:flex">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              if (voiceEnabled) speakText(message.reply);
            }}
            className="text-left leading-snug hover:text-[var(--ink-primary)]"
          >
            <span className="font-semibold text-[var(--accent-forest)]">
              Margie:
            </span>{" "}
            <span className="line-clamp-2">{cleanTextForSpeech(message.reply)}</span>
          </button>
          <button
            type="button"
            aria-label="Dismiss Margie tip"
            onClick={() => setDismissedPath(pathname)}
            className="shrink-0 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Persistent Floating Cat Avatar Button */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const nextOpen = !open;
            setOpen(nextOpen);
            if (nextOpen && voiceEnabled && !isSpeaking) {
              speakText(message.reply);
            }
          }}
          aria-expanded={open}
          aria-label="Open Margie study cat companion"
          className={`group relative flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 pr-3.5 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-forest)] hover:shadow-xl ${
            isSpeaking ? "ring-2 ring-[#8ce043]" : ""
          }`}
        >
          <div className="margie-bob flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#2e7d14]/25 bg-[#edfbe2]">
            <MargiSpeakingSvg
              pose={pose}
              isPlaying={isSpeaking}
              caption="Margie cat avatar"
              className="h-11 w-11"
            />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1">
              <span className="font-serif text-sm font-semibold text-[var(--ink-primary)]">
                Margie
              </span>
              {isSpeaking ? (
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
              ) : (
                <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
              )}
            </div>
            <span className="block text-[10px] font-medium text-[var(--ink-muted)]">
              {isSpeaking ? "Speaking…" : "Ask & Speak"}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
