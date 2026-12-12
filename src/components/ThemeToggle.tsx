"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n";

interface ThemeToggleProps {
  labels: Dictionary["theme"];
}

function getSystemScheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getCurrentStored(): "light" | "dark" | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem("color-scheme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

export function ThemeToggle({ labels }: ThemeToggleProps) {
  const [renderedScheme, setRenderedScheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const sync = () => {
      const stored = getCurrentStored();
      const effective = stored ?? getSystemScheme();
      setRenderedScheme(effective);
      const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="color-scheme"]'
      );
      if (meta) {
        meta.content = stored ?? "light dark";
      }
    };

    sync();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") sync();
    };

    mq.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const handleToggle = () => {
    const system = getSystemScheme();
    const target = renderedScheme === "dark" ? "light" : "dark";
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );

    try {
      if (target === system) {
        localStorage.removeItem("color-scheme");
        if (meta) meta.content = "light dark";
      } else {
        localStorage.setItem("color-scheme", target);
        if (meta) meta.content = target;
      }
    } catch {
      if (meta) meta.content = target;
    }

    setRenderedScheme(target);
  };

  const nextLabel =
    renderedScheme === "dark" ? labels.switchToLight : labels.switchToDark;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={nextLabel}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-2.5 text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
    >
      {renderedScheme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
      <span className="sr-only">{nextLabel}</span>
    </button>
  );
}
