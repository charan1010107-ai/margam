import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/security";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Onboarding",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = sanitizeReturnTo(params.returnTo, "/dashboard");
  const session = await getVerifiedSession();

  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent("/onboarding")}`);
  }

  const profile = await withStudentContext(session.userId, async (tx) => {
    const existing = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
    });
    if (existing) return existing;
    return tx.studentProfile.create({
      data: {
        userId: session.userId,
        preferredLocale: "en",
        consentStatus: "PENDING_AGE_GATE",
      },
    });
  });

  return (
    <OnboardingFlow
      initialProfile={{
        nickname: profile.nickname,
        preferredLocale: profile.preferredLocale,
        ageBand: profile.ageBand,
        consentStatus: profile.consentStatus,
        examTarget: profile.examTarget,
        targetYear: profile.targetYear,
        studyStage: profile.studyStage,
        dailySubjects: profile.dailySubjects,
        difficultTopics: profile.difficultTopics,
        studyMinutes: profile.studyMinutes,
        preferredVideoLang: profile.preferredVideoLang,
        interests: profile.interests,
        district: profile.district,
        onboardingStep: profile.onboardingStep,
        voiceOptIn: profile.voiceOptIn,
        voiceSpeed: profile.voiceSpeed,
      }}
      returnTo={returnTo}
    />
  );
}
