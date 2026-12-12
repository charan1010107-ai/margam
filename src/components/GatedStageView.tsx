import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary, normalizeLocale } from "@/lib/i18n";
import { AppShell } from "@/components/AppShell";

interface GatedStageViewProps {
  routeTitle: string;
  targetStage: string;
  withShell?: boolean;
}

export async function GatedStageView({
  routeTitle,
  targetStage,
  withShell = true,
}: GatedStageViewProps) {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get("margam_locale")?.value);
  const dict = getDictionary(locale);

  const card = (
    <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <span className="inline-block rounded-md bg-[var(--accent-marigold)] px-2.5 py-1 text-xs font-bold text-[var(--accent-marigold-ink)]">
        {dict.shell.gated.badge} • {targetStage}
      </span>
      <h1 className="mt-4 text-2xl font-semibold text-[var(--ink-primary)]">
        {routeTitle}
      </h1>
      <p className="mt-2 text-base text-[var(--ink-secondary)]">
        {dict.shell.gated.description}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
      >
        {dict.shell.gated.backHome}
      </Link>
    </div>
  );

  if (!withShell) {
    return (
      <main
        lang={locale}
        className="flex min-h-screen items-center justify-center bg-[var(--bg-paper)] px-[18px] py-12"
      >
        {card}
      </main>
    );
  }

  return (
    <AppShell locale={locale} dict={dict}>
      {card}
    </AppShell>
  );
}
