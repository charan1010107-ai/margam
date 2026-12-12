import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import { SettingsView } from "@/components/settings/SettingsView";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fsettings");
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

  const dict = getDictionary(profile.preferredLocale);

  return (
    <AppShell locale={profile.preferredLocale} dict={dict}>
      <SettingsView
        email={session.email}
        initialProfile={{
          nickname: profile.nickname,
          preferredLocale: profile.preferredLocale,
          examTarget: profile.examTarget,
          dailySubjects: profile.dailySubjects,
          studyMinutes: profile.studyMinutes,
          voiceOptIn: profile.voiceOptIn,
          voiceSpeed: profile.voiceSpeed,
          consentStatus: profile.consentStatus,
        }}
      />
    </AppShell>
  );
}
