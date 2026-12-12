import { redirect } from "next/navigation";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/security";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata = {
  title: "Sign in",
};

export default async function LoginPage({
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

  return <LoginForm returnTo={returnTo} />;
}
