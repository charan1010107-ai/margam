"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, RotateCcw, Square } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiSpeakingSvg, type MargiPose } from "@/components/MargiSpeakingSvg";

interface MargiVoicePlayerProps {
  text: string;
  locale: Locale;
  pose?: MargiPose;
  defaultOptIn?: boolean;
  defaultSpeed?: number;
  onOptInChange?: (optIn: boolean) => void;
  onSpeedChange?: (speed: number) => void;
  suppressed?: boolean;
}

const SPEEDS = [0.85, 1.0, 1.15, 1.25] as const;

export function MargiVoicePlayer({
  text,
  locale,
  pose = "encouragement",
  defaultOptIn = false,
  defaultSpeed = 1.0,
  onOptInChange,
  onSpeedChange,
  suppressed = false,
}: MargiVoicePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(!defaultOptIn);
  const [speed, setSpeed] = useState<number>(defaultSpeed);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voicesReady, setVoicesReady] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsPlaying(false);
  }, []);

  // Cancel stale utterances on text change, unmount, or mute
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [text, stopSpeech]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const handleVoices = () => setVoicesReady(true);
    handleVoices();
    window.speechSynthesis.addEventListener("voiceschanged", handleVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handleVoices);
    };
  }, []);

  const pickVoice = useCallback(
    (targetLocale: Locale): SpeechSynthesisVoice | null => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return null;
      }
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLocale === "te" ? "te" : "en";
      const exactRegion = targetLocale === "te" ? "te-IN" : "en-IN";

      // Never silently switch languages: match exact locale prefix only
      return (
        voices.find((v) => v.lang.toLowerCase() === exactRegion.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ??
        null
      );
    },
    []
  );

  const speak = useCallback(() => {
    if (suppressed) return;
    stopSpeech();
    setVoiceNotice(null);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice(
        locale === "te"
          ? "ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు — టెక్స్ట్ క్యాప్షన్ మోడ్‌లో ఉంది."
          : "Speech synthesis is unavailable in this browser — showing text captions."
      );
      return;
    }

    const voice = pickVoice(locale);
    if (!voice && voicesReady) {
      setVoiceNotice(
        locale === "te"
          ? "తెలుగు వాయిస్ పరికరంలో కనుగొనబడలేదు — టెక్స్ట్ క్యాప్షన్‌లతో చదవండి."
          : "No en-IN / English voice found on this device — showing text captions."
      );
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale === "te" ? "te-IN" : "en-IN";
    if (voice) utterance.voice = voice;
    utterance.rate = speed;

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => {
      setIsPlaying(false);
      setVoiceNotice(
        locale === "te"
          ? "ఆడియో ప్లే చేయలేకపోయాము — క్యాప్షన్ చదవండి."
          : "Could not play audio — please read captions below."
      );
    };

    utteranceRef.current = utterance;
    setIsMuted(false);
    onOptInChange?.(true);
    window.speechSynthesis.speak(utterance);
  }, [locale, onOptInChange, pickVoice, speed, stopSpeech, suppressed, text, voicesReady]);

  const toggleMute = () => {
    if (!isMuted) {
      stopSpeech();
      setIsMuted(true);
      onOptInChange?.(false);
    } else {
      setIsMuted(false);
      onOptInChange?.(true);
      speak();
    }
  };

  if (suppressed) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <MargiSpeakingSvg
          pose={isPlaying ? "speaking" : pose}
          isPlaying={isPlaying}
          caption={text}
          className="h-auto w-28 shrink-0"
        />

        <div className="flex-1">
          <p
            aria-live="polite"
            className="text-sm font-medium leading-relaxed text-[var(--ink-primary)] sm:text-base"
          >
            {text}
          </p>

          {voiceNotice && (
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
              {voiceNotice}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={speak}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isPlaying ? "Replay" : "Speak"}</span>
            </button>

            {isPlaying && (
              <button
                type="button"
                onClick={stopSpeech}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </button>
            )}

            <button
              type="button"
              onClick={speak}
              aria-label="Replay line"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={isMuted}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMuted ? "Muted" : "Mute"}</span>
            </button>

            <label className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[var(--ink-muted)]">
              <span>Speed</span>
              <select
                value={speed}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setSpeed(next);
                  onSpeedChange?.(next);
                }}
                className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-paper)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)]"
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
