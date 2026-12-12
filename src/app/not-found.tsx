import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary, normalizeLocale } from "@/lib/i18n";

export default async function NotFound() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("margam_locale")?.value);
  const dict = getDictionary(locale);

  return (
    <main
      lang={locale}
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-paper)] px-[18px] text-center"
    >
      <p className="font-mono text-sm font-semibold text-[var(--accent-forest)]">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-[var(--ink-primary)]">
        {dict.errors.notFoundTitle}
      </h1>
      <p className="mt-3 max-w-md text-base text-[var(--ink-secondary)]">
        {dict.errors.notFoundBody}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
      >
        {dict.errors.notFoundCta}
      </Link>
    </main>
  );
}
