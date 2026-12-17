import { redirect } from "next/navigation";
import type { Subject } from "@prisma/client";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { computeStreak, getIstDateString } from "@/lib/ist";
import { getOrCreateDailyAssignments } from "@/lib/daily-service";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import { DashboardView } from "@/components/dashboard/DashboardView";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fdashboard");
  }

  const istDate = getIstDateString();
  const allowSamples = isSampleAllowed();

  const data = await withStudentContext(session.userId, async (tx) => {
    let profile = await tx.studentProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!profile) {
      profile = await tx.studentProfile.create({
        data: {
          userId: session.userId,
          preferredLocale: "en",
          consentStatus: "PENDING_AGE_GATE",
        },
      });
    }

    if (!profile.onboardingCompleted) {
      return { redirectToOnboarding: true as const };
    }

    const subjects = (
      profile.dailySubjects.length > 0
        ? profile.dailySubjects
        : ["MATHS", "PHYSICS", "CHEMISTRY"]
    ) as Subject[];

    const [assignments, activities, allSubs] = await Promise.all([
      getOrCreateDailyAssignments(tx, {
        userId: session.userId,
        examTarget: profile.examTarget,
        targetYear: profile.targetYear ?? 2027,
        subjects,
        istDate,
        locale: profile.preferredLocale,
        allowSamples,
      }),
      tx.studentDayActivity.findMany({
        where: { userId: session.userId },
        select: { istDate: true },
      }),
      tx.dailySubmission.findMany({
        where: { userId: session.userId },
        include: {
          assignment: {
            include: {
              question: {
                select: {
                  id: true,
                  subject: true,
                  chapterEn: true,
                  chapterTe: true,
                },
              },
            },
          },
        },
        orderBy: { submittedAt: "desc" },
        take: 100,
      }),
    ]);

    const registrationIstDate = getIstDateString(profile.createdAt);
    const streak = computeStreak(
      activities.map((a) => a.istDate),
      istDate,
      registrationIstDate
    );

    const perfMap = new Map<string, { correct: number; attempted: number }>();
    for (const s of subjects) {
      perfMap.set(s, { correct: 0, attempted: 0 });
    }
    const recentMistakes: Array<{
      questionId: string;
      subject: string;
      chapter: string;
      istDate: string;
    }> = [];

    for (const sub of allSubs) {
      const subj = sub.assignment.subject;
      const entry = perfMap.get(subj) ?? { correct: 0, attempted: 0 };
      entry.attempted += 1;
      if (sub.isCorrect) entry.correct += 1;
      perfMap.set(subj, entry);

      if (!sub.isCorrect && recentMistakes.length < 5) {
        recentMistakes.push({
          questionId: sub.assignment.question.id,
          subject: subj,
          chapter:
            profile.preferredLocale === "te"
              ? sub.assignment.question.chapterTe
              : sub.assignment.question.chapterEn,
          istDate: sub.assignment.istDate,
        });
      }
    }

    return {
      redirectToOnboarding: false as const,
      profile,
      streak,
      assignments,
      performance: Array.from(perfMap.entries()).map(([subject, stats]) => ({
        subject,
        ...stats,
      })),
      recentMistakes,
    };
  });

  if (data.redirectToOnboarding) {
    redirect("/onboarding");
  }

  const dict = getDictionary(data.profile.preferredLocale);

  return (
    <AppShell locale={data.profile.preferredLocale} dict={dict}>
      <DashboardView
        locale={data.profile.preferredLocale}
        nickname={data.profile.nickname}
        examTarget={data.profile.examTarget}
        istDate={istDate}
        streak={data.streak}
        assignments={data.assignments}
        performance={data.performance}
        recentMistakes={data.recentMistakes}
      />
    </AppShell>
  );
}
