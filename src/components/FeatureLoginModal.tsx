"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Eye, EyeOff, AlertCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { MargiSpeakingSvg } from "@/components/MargiSpeakingSvg";

interface FeatureLoginModalProps {
  open: boolean;
  featureTitle: string;
  returnTo: string;
  onClose: () => void;
}

/**
 * Accessible native <dialog> login modal opened when a guest clicks any feature glimpse.
 * Follows Modern Web Guidance: showModal(), no manual role="dialog"/aria-modal,
 * closedby="any" + Safari backdrop click fallback.
 */
export function FeatureLoginModal({
  open,
  featureTitle,
  returnTo,
  onClose,
}: FeatureLoginModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Safari fallback for closedby="any"
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (res.error) {
        setError("Invalid email or password. Please check and try again.");
        return;
      }
      dialogRef.current?.close();
      router.push(`/auth/callback?returnTo=${encodeURIComponent(returnTo)}`);
      router.refresh();
    } catch {
      setError("Could not sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="feature-modal-title"
      className="m-auto w-[calc(100%-24px)] max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--ink-primary)] shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <MargiSpeakingSvg
            pose="encouragement"
            isPlaying={false}
            caption="Margi invites you to sign in"
            className="h-auto w-14 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
              {featureTitle}
            </p>
            <h2
              id="feature-modal-title"
              className="text-xl font-semibold text-[var(--ink-primary)]"
            >
              Sign in to open {featureTitle}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close sign in dialog"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-rule)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        <div>
          <label
            htmlFor="modal-email"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Email address
          </label>
          <input
            id="modal-email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="modal-password"
              className="block text-sm font-medium text-[var(--ink-primary)]"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--accent-forest)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1">
            <input
              id="modal-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 pr-12 text-base text-[var(--ink-primary)]"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)] disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-3 text-xs text-[var(--ink-secondary)]">
        <span>New to Margam?</span>
        <Link
          href={`/signup?returnTo=${encodeURIComponent(returnTo)}`}
          className="font-semibold text-[var(--accent-forest)] hover:underline"
        >
          Create free account →
        </Link>
      </div>
    </dialog>
  );
}
