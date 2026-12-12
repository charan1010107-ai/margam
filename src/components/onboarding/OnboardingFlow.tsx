"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Code2,
  Bot,
  Music,
  Sparkles,
  Trophy,
  Palette,
  PenTool,
  HeartHandshake,
  Camera,
  Briefcase,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MargiVoicePlayer } from "@/components/MargiVoicePlayer";

export interface OnboardingInitialProfile {
  nickname: string | null;
  preferredLocale: Locale;
  ageBand: "UNDER_18" | "ADULT_18_PLUS" | null;
  consentStatus:
    | "PENDING_AGE_GATE"
    | "PENDING_GUARDIAN"
    | "APPROVED"
    | "NOT_REQUIRED"
    | "REVOKED";
  examTarget: "AP" | "TG" | "BOTH";
  targetYear: number | null;
  studyStage: string | null;
  dailySubjects: string[];
  difficultTopics: string[];
  studyMinutes: number | null;
  preferredVideoLang: string | null;
  interests: string[];
  district: string | null;
  onboardingStep: number;
  voiceOptIn: boolean;
  voiceSpeed: number;
}

interface OnboardingFlowProps {
  initialProfile: OnboardingInitialProfile;
  returnTo: string;
}

const HOBBIES = [
  { id: "coding", labelEn: "Coding", labelTe: "కోడింగ్", Icon: Code2 },
  { id: idOf("robotics"), labelEn: "Robotics", labelTe: "రోబోటిక్స్", Icon: Bot },
  { id: "music", labelEn: "Music", labelTe: "సంగీతం", Icon: Music },
  { id: "dance", labelEn: "Dance", labelTe: "నృత్యం", Icon: Sparkles },
  { id: "sport", labelEn: "Sport", labelTe: "క్రీడలు", Icon: Trophy },
  { id: "art", labelEn: "Art", labelTe: "కళలు", Icon: Palette },
  { id: "writing", labelEn: "Writing", labelTe: "రచన", Icon: PenTool },
  {
    id: "volunteering",
    labelEn: "Volunteering",
    labelTe: "సేవ",
    Icon: HeartHandshake,
  },
  { id: "photography", labelEn: "Photography", labelTe: "ఫోటోగ్రఫీ", Icon: Camera },
  {
    id: "entrepreneurship",
    labelEn: "Entrepreneurship",
    labelTe: "వ్యాపారవేత్త",
    Icon: Briefcase,
  },
] as const;

function idOf<T extends string>(v: T): T {
  return v;
}

const TRICKY_TOPICS = [
  "Matrices & Determinants",
  "Calculus",
  "Coordinate Geometry",
  "Kinematics",
  "Electrostatics",
  "Optics",
  "Atomic Structure",
  "Organic Mechanisms",
  "Thermodynamics",
];

export function OnboardingFlow({
  initialProfile,
  returnTo,
}: OnboardingFlowProps) {
  const router = useRouter();
  const [consentStatus, setConsentStatus] = useState(
    initialProfile.consentStatus
  );
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianSent, setGuardianSent] = useState(false);

  const [step, setStep] = useState<number>(initialProfile.onboardingStep || 1);
  const [locale, setLocale] = useState<Locale>(initialProfile.preferredLocale);
  const [nickname, setNickname] = useState(initialProfile.nickname ?? "");
  const [studyStage, setStudyStage] = useState(
    initialProfile.studyStage ?? "INTER_2"
  );
  const [targetYear, setTargetYear] = useState<number | null>(
    initialProfile.targetYear
  );
  const [examTarget, setExamTarget] = useState<"AP" | "TG" | "BOTH">(
    initialProfile.examTarget
  );
  const [dailySubjects, setDailySubjects] = useState<string[]>(
    initialProfile.dailySubjects.length > 0
      ? initialProfile.dailySubjects
      : ["MATHS", "PHYSICS", "CHEMISTRY"]
  );
  const [difficultTopics, setDifficultTopics] = useState<string[]>(
    initialProfile.difficultTopics
  );
  const [studyMinutes, setStudyMinutes] = useState<number>(
    initialProfile.studyMinutes ?? 45
  );
  const [preferredVideoLang, setPreferredVideoLang] = useState<string>(
    initialProfile.preferredVideoLang ?? "both"
  );
  const [interests, setInterests] = useState<string[]>(
    initialProfile.interests
  );
  const [district, setDistrict] = useState<string>(
    initialProfile.district ?? "ONLINE_ONLY"
  );
  const [voiceOptIn, setVoiceOptIn] = useState(initialProfile.voiceOptIn);
  const [voiceSpeed, setVoiceSpeed] = useState(initialProfile.voiceSpeed);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAgeBand = async (ageBand: "UNDER_18" | "ADULT_18_PLUS") => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/consent/age-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ageBand }),
      });
      const data = (await res.json()) as {
        profile?: { consentStatus: typeof consentStatus };
        error?: string;
      };
      if (!res.ok || !data.profile) {
        setError(data.error ?? "Could not record age band.");
        return;
      }
      setConsentStatus(data.profile.consentStatus);
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/consent/guardian-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guardianEmail: guardianEmail.trim() }),
      });
      const data = (await res.json()) as { sent?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not send guardian request.");
        return;
      }
      setGuardianSent(true);
    } catch {
      setError("Could not send guardian request right now.");
    } finally {
      setSaving(false);
    }
  };

  const persistDraft = async (nextStep: number, completed = false) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: nickname.trim() || null,
          preferredLocale: locale,
          studyStage,
          targetYear,
          examTarget,
          dailySubjects,
          difficultTopics,
          studyMinutes,
          preferredVideoLang,
          interests,
          district: district.trim() || "ONLINE_ONLY",
          onboardingStep: nextStep,
          onboardingCompleted: completed,
          voiceOptIn,
          voiceSpeed,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save progress.");
        return false;
      }
      return true;
    } catch {
      setError("Could not save progress. Your inputs are preserved.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const goNext = async () => {
    const next = Math.min(5, step + 1);
    const ok = await persistDraft(next, false);
    if (ok) setStep(next);
  };

  const handleFinish = async () => {
    const ok = await persistDraft(5, true);
    if (ok) {
      router.push(returnTo);
      router.refresh();
    }
  };

  // Gate 1: Age-band & Guardian Consent before collecting personal preferences
  if (
    consentStatus === "PENDING_AGE_GATE" ||
    consentStatus === "PENDING_GUARDIAN" ||
    consentStatus === "REVOKED"
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center bg-[var(--bg-paper)] px-[18px] py-12">
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            Privacy &amp; Consent
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--ink-primary)]">
            Before we set up your notebook
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Margam shows zero ads, keeps all student profiles private, and never
            collects precise location. Students under 18 require a parent or
            guardian’s verified approval before saving personal study data.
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

          {consentStatus === "PENDING_AGE_GATE" && (
            <div className="mt-6 space-y-3">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Select your age group:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAgeBand("ADULT_18_PLUS")}
                  className="min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-3 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                >
                  I am 18 or older
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAgeBand("UNDER_18")}
                  className="min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-4 py-3 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-forest)]"
                >
                  I am under 18
                </button>
              </div>
            </div>
          )}

          {consentStatus === "PENDING_GUARDIAN" && (
            <form onSubmit={handleSendGuardian} className="mt-6 space-y-4">
              <p className="text-sm text-[var(--ink-secondary)]">
                Ask your parent or guardian to approve your account via a
                single-use link sent to their email.
              </p>
              {guardianSent ? (
                <div className="rounded-xl bg-[var(--bg-subtle)] p-4 text-sm text-[var(--ink-primary)]">
                  <div className="flex items-center gap-2 font-semibold text-[var(--accent-forest)]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Approval email sent</span>
                  </div>
                  <p className="mt-1">
                    Once your guardian clicks the approval link, refresh this
                    page to continue setup.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="guardian-email"
                      className="block text-sm font-medium text-[var(--ink-primary)]"
                    >
                      Parent or guardian email
                    </label>
                    <input
                      id="guardian-email"
                      type="email"
                      required
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)]"
                  >
                    {saving ? "Sending…" : "Send guardian approval link"}
                  </button>
                </>
              )}
            </form>
          )}

          {consentStatus === "REVOKED" && (
            <p className="mt-5 rounded-xl bg-[var(--bg-paper)] p-4 text-sm text-[var(--ink-secondary)]">
              Consent has been revoked for this account, so personal study data
              cannot be stored. You can still use the guest preview on the home
              page.
            </p>
          )}

          <div className="mt-6 border-t border-[var(--border-rule)] pt-4 text-sm">
            <Link
              href="/#preview"
              className="font-medium text-[var(--accent-forest)] hover:underline"
            >
              ← Continue in guest mode without saving personal data
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const firstSubject = dailySubjects[0] ?? "PHYSICS";
  const firstHobby = interests[0] ?? null;
  const summaryLine =
    locale === "te"
      ? `${nickname ? `${nickname}, ` : ""}మనం ${firstSubject} తో మొదలుపెడదాం.${firstHobby ? ` నేను ${firstHobby} వర్క్‌షాప్‌లు కూడా చూస్తాను.` : ""}`
      : `${nickname ? `${nickname}, ` : ""}let’s start with ${firstSubject}.${firstHobby ? ` I’ll also look for ${firstHobby} workshops.` : ""}`;

  const margiPromptByStep: Record<number, string> = {
    1:
      locale === "te"
        ? "నమస్కారం, నేను మార్గి. మిమ్మల్ని ఏమని పిలవాలి?"
        : "Hi, I’m Margi. What should I call you?",
    2:
      locale === "te"
        ? "మీరు ఏ తరగతిలో ఉన్నారు మరియు ఏ EAPCET పరీక్షకు సిద్ధమవుతున్నారు?"
        : "Tell me your current stage and whether you are preparing for AP, TG, or both.",
    3:
      locale === "te"
        ? "రోజువారీ అభ్యాసం కోసం కనీసం ఒక సబ్జెక్ట్ ఎంచుకోండి. పూర్తి మాక్‌లు అధికారిక నమూనాలోనే ఉంటాయి."
        : "Pick at least one daily subject. Full mocks always keep their official exam structure.",
    4:
      locale === "te"
        ? "మీకు నచ్చే హాబీలు మరియు రోజువారీ సమయాన్ని ఎంచుకోండి."
        : "Pick your study minutes, video language, and any hobbies you enjoy.",
    5: summaryLine,
  };

  return (
    <main
      lang={locale}
      className="mx-auto min-h-screen max-w-2xl bg-[var(--bg-paper)] px-[18px] py-10 sm:py-14"
    >
      {/* Progress bar */}
      <div className="mb-6 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
        <span>Step {step} of 5</span>
        <div className="flex gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((s) => (
            <span
              key={s}
              className={`h-2 w-8 rounded-full ${
                s <= step
                  ? "bg-[var(--accent-forest)]"
                  : "bg-[var(--border-rule)]"
              }`}
            />
          ))}
        </div>
      </div>

      <MargiVoicePlayer
        text={margiPromptByStep[step] ?? margiPromptByStep[1]!}
        locale={locale}
        pose={step === 5 ? "celebration" : "listening"}
        defaultOptIn={voiceOptIn}
        defaultSpeed={voiceSpeed}
        onOptInChange={setVoiceOptIn}
        onSpeedChange={setVoiceSpeed}
      />

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--error-bg)] p-3 text-sm text-[var(--error-rust)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Preferred language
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
              <label
                htmlFor="onboarding-nickname"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Nickname (optional)
              </label>
              <input
                id="onboarding-nickname"
                type="text"
                maxLength={40}
                placeholder="e.g. Anu"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-base text-[var(--ink-primary)]"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Current study stage
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["INTER_1", "Intermediate 1st Year"],
                    ["INTER_2", "Intermediate 2nd Year"],
                    ["REPEAT", "Repeat Aspirant"],
                    ["OTHER", "Other"],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={studyStage === code}
                    onClick={() => setStudyStage(code)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-left text-sm font-medium ${
                      studyStage === code
                        ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Target EAPCET exam
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                AP and TG dates, syllabi and blueprints are tracked separately.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ["AP", "AP EAPCET"],
                    ["TG", "TG EAPCET"],
                    ["BOTH", "Both AP & TG"],
                  ] as const
                ).map(([code, label]) => (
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
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Target exam year
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[2027, 2028, null].map((yr) => (
                  <button
                    key={String(yr)}
                    type="button"
                    aria-pressed={targetYear === yr}
                    onClick={() => setTargetYear(yr)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium ${
                      targetYear === yr
                        ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {yr ?? "Undecided"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Daily practice subjects (choose at least one)
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Full mock exams always retain their official MPC structure.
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
                          ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Topics that feel tricky (optional)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TRICKY_TOPICS.map((topic) => {
                  const active = difficultTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setDifficultTopics((prev) =>
                          prev.includes(topic)
                            ? prev.filter((t) => t !== topic)
                            : [...prev, topic]
                        )
                      }
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <label
                htmlFor="onboarding-minutes"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Daily study goal:{" "}
                <span className="tabular-nums">{studyMinutes} minutes</span>
              </label>
              <input
                id="onboarding-minutes"
                type="range"
                min={15}
                max={180}
                step={15}
                value={studyMinutes}
                onChange={(e) => setStudyMinutes(Number(e.target.value))}
                className="mt-2 h-2 w-full accent-[var(--accent-forest)]"
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Preferred video lesson language
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ["en", "English"],
                    ["te", "Telugu"],
                    ["both", "Both"],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={preferredVideoLang === code}
                    onClick={() => setPreferredVideoLang(code)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium ${
                      preferredVideoLang === code
                        ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                        : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Interests for events &amp; workshops (optional)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {HOBBIES.map(({ id, labelEn, labelTe, Icon }) => {
                  const active = interests.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setInterests((prev) =>
                          prev.includes(id)
                            ? prev.filter((x) => x !== id)
                            : [...prev, id]
                        )
                      }
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                        active
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{locale === "te" ? labelTe : labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="onboarding-district"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Broad district or online-only (optional)
              </label>
              <input
                id="onboarding-district"
                type="text"
                maxLength={60}
                placeholder="ONLINE_ONLY or e.g. Hyderabad, Visakhapatnam"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
              Review your study plan
            </h1>
            <p className="rounded-xl bg-[var(--bg-paper)] p-4 text-sm font-medium text-[var(--ink-primary)]">
              {summaryLine}
            </p>
            <dl className="divide-y divide-[var(--border-rule)] text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-[var(--ink-muted)]">Language</dt>
                <dd className="font-medium">{locale === "te" ? "తెలుగు" : "English"}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--ink-muted)]">Target</dt>
                <dd className="font-medium">
                  {examTarget} {targetYear ?? "(Undecided year)"}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--ink-muted)]">Daily subjects</dt>
                <dd className="font-medium">{dailySubjects.join(", ")}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--ink-muted)]">Daily time</dt>
                <dd className="font-medium tabular-nums">{studyMinutes} min</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--ink-muted)]">Interests</dt>
                <dd className="font-medium">
                  {interests.length > 0 ? interests.join(", ") : "None selected"}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Navigation controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-5">
          {step > 1 ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)]"
            >
              Back
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            {step < 5 && (
              <button
                type="button"
                disabled={saving}
                onClick={goNext}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-rule)] px-4 py-2 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Skip
              </button>
            )}

            {step < 5 ? (
              <button
                type="button"
                disabled={saving}
                onClick={goNext}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
              >
                {saving ? "Saving…" : "Continue"}
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-forest)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
              >
                {saving ? "Saving plan…" : "Save & open Dashboard"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
