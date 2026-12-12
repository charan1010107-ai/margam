"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { MargamMark } from "@/components/MargiIllustrations";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });
      // Always show neutral confirmation to prevent account enumeration
      setSubmitted(true);
    } catch {
      setError("Could not send reset email right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-paper)] px-[18px] py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink-primary)]"
        >
          <MargamMark className="h-8 w-8" />
          <span className="font-serif text-xl font-semibold">Margam</span>
        </Link>

        <h1 className="mt-4 text-2xl font-semibold text-[var(--ink-primary)]">
          Reset your password
        </h1>

        {submitted ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              If an account exists for <strong>{email}</strong>, a password
              reset link has been sent. Please check your inbox.
            </p>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-sm text-[var(--ink-secondary)]">
              Enter your account email and we will send a single-use reset link.
            </p>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
              >
                {error}
              </p>
            )}
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] disabled:opacity-60"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
