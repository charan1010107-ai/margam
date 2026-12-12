"use client";

import { useEffect, useState } from "react";
import { CursiveMargamLogo } from "@/components/CursiveMargamLogo";

/**
 * Full-screen centered intro showing giant cursive "Margam." + gold medal,
 * then smoothly sliding upward ("way up") to reveal the hero.
 * Skips immediately when prefers-reduced-motion is enabled.
 */
export function MargamIntroReveal() {
  const [phase, setPhase] = useState<"drawing" | "lifting" | "done">("drawing");

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const liftTimer = setTimeout(
      () => setPhase(reduced ? "done" : "lifting"),
      reduced ? 0 : 1950
    );
    const doneTimer = setTimeout(
      () => setPhase("done"),
      reduced ? 0 : 2850
    );
    return () => {
      clearTimeout(liftTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase("done")}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1320] px-6 transition-transform duration-900 ease-in-out ${
        phase === "lifting" ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <CursiveMargamLogo
        strokeColor="#60A5FA"
        className="h-auto w-[min(88vw,680px)]"
      />
      <p className="mt-4 text-sm font-medium uppercase tracking-widest text-[#94A3B8]">
        Margam • The Way
      </p>
    </div>
  );
}
