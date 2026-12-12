"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { MargamMark } from "@/components/MargiIllustrations";

function ConsentVerifyInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "approved" | "revoked" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  const handleDecision = async (decision: "approve" | "decline") => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    setStatus("submitting");
    try {
      const res = await fetch("/api/consent/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, decision }),
      });
      const data = (await res.json()) as {
        consentStatus?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Verification failed.");
        return;
      }
      setStatus(decision === "approve" ? "approved" : "revoked");
    } catch {
      setStatus("error");
      setMessage("Could not process your decision right now.");
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-paper)] px-[18px] py-12">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-[var(--ink-primary)]"
        >
          <MargamMark className="h-8 w-8" />
          <span className="font-serif text-xl font-semibold">Margam</span>
        </Link>

        <h1 className="mt-4 text-2xl font-semibold text-[var(--ink-primary)]">
          Guardian approval
        </h1>

        {status === "approved" && (
          <div className="mt-4 space-y-3 rounded-xl bg-[var(--bg-subtle)] p-4 text-sm text-[var(--ink-primary)]">
            <div className="flex items-center gap-2 font-semibold text-[var(--accent-forest)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Approval recorded</span>
            </div>
            <p>
              The student can now save their EAPCET study plan and progress.
              Margam has no ads, no public profiles, and no location tracking.
            </p>
          </div>
        )}

        {status === "revoked" && (
          <div className="mt-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] p-4 text-sm text-[var(--ink-secondary)]">
            Consent declined. Personal study data will not be stored for this
            account.
          </div>
        )}

        {status === "error" && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-4 text-sm text-[var(--error-rust)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        {(status === "idle" || status === "submitting") && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              A student under 18 requested your permission to save their EAPCET
              study plan, practice history, and revision schedule on Margam
              (Policy 2026-12-v1).
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={status === "submitting"}
                onClick={() => handleDecision("approve")}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
              >
                Approve student account
              </button>
              <button
                type="button"
                disabled={status === "submitting"}
                onClick={() => handleDecision("decline")}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)]"
              >
                Decline
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ConsentVerifyPage() {
  return (
    <Suspense fallback={null}>
      <ConsentVerifyInner />
    </Suspense>
  );
}
