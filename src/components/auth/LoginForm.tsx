"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { MargamMark } from "@/components/MargiIllustrations";

interface LoginFormProps {
  returnTo: string;
}

export function LoginForm({ returnTo }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        // Generic message to prevent account enumeration
        setError("Invalid email or password. Please check and try again.");
        return;
      }

      router.push(`/auth/callback?returnTo=${encodeURIComponent(returnTo)}`);
      router.refresh();
    } catch {
      setError("Could not sign in right now. Please try again.");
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
          Sign in to your notebook
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Continue your EAPCET practice in English or Telugu.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-[var(--ink-primary)]"
            >
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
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
            <div className="relative mt-1.5">
              <input
                id="login-password"
                name="password"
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
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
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

        <div className="mt-6 border-t border-[var(--border-rule)] pt-4 text-center text-sm text-[var(--ink-secondary)]">
          New to Margam?{" "}
          <Link
            href={`/signup?returnTo=${encodeURIComponent(returnTo)}`}
            className="font-semibold text-[var(--accent-forest)] hover:underline"
          >
            Create an account
          </Link>
        </div>
      </div>
    </main>
  );
}
