import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary, normalizeLocale } from "@/lib/i18n";

export const metadata = {
  title: "Privacy Policy",
};

export default async function PrivacyPage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("margam_locale")?.value);
  const dict = getDictionary(locale);

  return (
    <main
      lang={locale}
      className="mx-auto min-h-screen max-w-3xl bg-[var(--bg-paper)] px-[18px] py-12 sm:px-6"
    >
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--accent-forest)] hover:underline"
      >
        ← {dict.brand.name}
      </Link>

      <div
        role="note"
        className="mt-4 rounded-xl border border-[var(--accent-marigold)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--ink-primary)]"
      >
        {dict.policies.draftBanner}
      </div>

      <h1 className="mt-6 text-3xl font-semibold text-[var(--ink-primary)]">
        {dict.policies.privacyTitle}
      </h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        <p>
          Margam collects only the information needed to run your study plan,
          practice history, and spaced-repetition schedule.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>No third-party advertising trackers or public student profiles.</li>
          <li>No precise GPS or background location tracking.</li>
          <li>
            Minor accounts require separately verified guardian approval before
            personal data storage.
          </li>
          <li>
            Students can export their data or request account deletion from
            Settings once signed in.
          </li>
        </ul>
      </div>
    </main>
  );
}
