import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = sanitizeReturnTo(params.returnTo, "/dashboard");

  const session = await getVerifiedSession();
  if (!session) {
    redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const profile = await withStudentContext(session.userId, async (tx) => {
    return tx.studentProfile.findUnique({
      where: { userId: session.userId },
      select: { onboardingCompleted: true },
    });
  });

  if (!profile || !profile.onboardingCompleted) {
    redirect(`/onboarding?returnTo=${encodeURIComponent(returnTo)}`);
  }

  redirect(returnTo);
}
