import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary, normalizeLocale } from "@/lib/i18n";

export const metadata = {
  title: "Terms of Use",
};

export default async function TermsPage() {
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
        {dict.policies.termsTitle}
      </h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        <p>
          Margam is an independent study companion for AP and Telangana EAPCET
          aspirants and is not affiliated with APSCHE, TGCHE, or JNTU.
        </p>
        <p>
          Official exam dates, eligibility rules, and scholarship deadlines
          always defer to the respective government or institutional notices
          cited alongside each entry.
        </p>
      </div>
    </main>
  );
}
