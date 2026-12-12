"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, CheckCircle2, AlertCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { Locale } from "@/lib/i18n";
import { AskMargiPanel } from "@/components/AskMargiPanel";

interface SettingsViewProps {
  email: string;
  initialProfile: {
    nickname: string | null;
    preferredLocale: Locale;
    examTarget: "AP" | "TG" | "BOTH";
    dailySubjects: string[];
    studyMinutes: number | null;
    voiceOptIn: boolean;
    voiceSpeed: number;
    consentStatus: string;
  };
}

export function SettingsView({ email, initialProfile }: SettingsViewProps) {
  const router = useRouter();
  const [nickname, setNickname] = useState(initialProfile.nickname ?? "");
  const [locale, setLocale] = useState<Locale>(initialProfile.preferredLocale);
  const [examTarget, setExamTarget] = useState<"AP" | "TG" | "BOTH">(
    initialProfile.examTarget
  );
  const [dailySubjects, setDailySubjects] = useState<string[]>(
    initialProfile.dailySubjects
  );
  const [voiceOptIn, setVoiceOptIn] = useState(initialProfile.voiceOptIn);
  const [consentStatus, setConsentStatus] = useState(
    initialProfile.consentStatus
  );
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: nickname.trim() || null,
          preferredLocale: locale,
          examTarget,
          dailySubjects,
          voiceOptIn,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save settings.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeConsent = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/consent/revoke", { method: "POST" });
      if (res.ok) {
        setConsentStatus("REVOKED");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setDeleteError(data.error ?? "Account deletion failed.");
        return;
      }
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--ink-primary)]">
            Settings
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">{email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--error-rust)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {saved && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-sm font-medium text-[var(--accent-forest)]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Settings saved. Your study history is preserved.</span>
          </div>
        )}

        <div>
          <label
            htmlFor="settings-nickname"
            className="block text-sm font-semibold text-[var(--ink-primary)]"
          >
            Nickname
          </label>
          <input
            id="settings-nickname"
            type="text"
            maxLength={40}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Language
          </p>
          <div className="mt-2 flex gap-2">
            {(["en", "te"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={locale === l}
                onClick={() => setLocale(l)}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold ${
                  locale === l
                    ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                }`}
              >
                {l === "en" ? "English" : "తెలుగు"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Exam target
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["AP", "TG", "BOTH"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={examTarget === code}
                onClick={() => setExamTarget(code)}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold ${
                  examTarget === code
                    ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Daily subjects
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["MATHS", "PHYSICS", "CHEMISTRY"] as const).map((sub) => {
              const active = dailySubjects.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setDailySubjects((prev) =>
                      prev.includes(sub)
                        ? prev.length > 1
                          ? prev.filter((s) => s !== sub)
                          : prev
                        : [...prev, sub]
                    )
                  }
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold ${
                    active
                      ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-[var(--ink-primary)]">
          <input
            type="checkbox"
            checked={voiceOptIn}
            onChange={(e) => setVoiceOptIn(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent-forest)]"
          />
          <span>Remember Margi voice opt-in (starts on click only)</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
        >
          {saving ? "Saving…" : "Save preferences"}
        </button>
      </form>

      <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">
          Privacy &amp; Consent
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Current consent status: <strong>{consentStatus}</strong>
        </p>
        {consentStatus !== "REVOKED" && (
          <button
            type="button"
            disabled={saving}
            onClick={handleRevokeConsent}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-[var(--error-rust)] px-4 py-2 text-sm font-medium text-[var(--error-rust)]"
          >
            Withdraw consent
          </button>
        )}
      </div>

      <div className="space-y-4 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">
          Data Export &amp; Account Deletion
        </h2>
        <p className="text-sm text-[var(--ink-secondary)]">
          Download a JSON copy of your profile, daily practice, test attempts,
          flashcard schedules, and saved opportunities.
        </p>
        <a
          href="/api/account/export"
          className="inline-flex min-h-[42px] items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
        >
          Export my data (JSON)
        </a>

        <form
          onSubmit={handleDeleteAccount}
          className="space-y-3 border-t border-[var(--border-rule)] pt-4"
        >
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Deleting your account permanently removes your profile, practice
            history, test attempts, and sessions immediately.
          </p>
          {deleteError && (
            <p role="alert" className="text-xs text-[var(--error-rust)]">
              {deleteError}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              required
              aria-label="Confirm password to delete account"
              placeholder="Enter password to confirm"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="min-h-[42px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 text-sm"
            />
            <button
              type="submit"
              disabled={saving || !deletePassword}
              className="min-h-[42px] rounded-xl bg-[var(--error-rust)] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              Delete account
            </button>
          </div>
        </form>
      </div>

      <AskMargiPanel locale={locale} />
    </div>
  );
}
