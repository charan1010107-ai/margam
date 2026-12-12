import { redirect } from "next/navigation";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/security";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata = {
  title: "Create account",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = sanitizeReturnTo(params.returnTo, "/dashboard");
  const session = await getVerifiedSession();

  if (session) {
    redirect(`/auth/callback?returnTo=${encodeURIComponent(returnTo)}`);
  }

  return <SignupForm returnTo={returnTo} />;
}
