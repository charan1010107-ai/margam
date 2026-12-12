"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { MargamMark } from "@/components/MargiIllustrations";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Missing or expired reset token.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (res.error) {
        setError(
          res.error.message ??
            "This reset link has expired or is invalid. Please request a new one."
        );
        return;
      }
      setDone(true);
    } catch {
      setError("Could not reset password right now.");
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
          Choose a new password
        </h1>

        {done ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-[var(--ink-secondary)]">
              Your password has been updated. Sign in with your new password.
            </p>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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
                htmlFor="new-password"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                New password (8+ characters)
              </label>
              <input
                id="new-password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] disabled:opacity-60"
            >
              {loading ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordInner />
    </Suspense>
  );
}
