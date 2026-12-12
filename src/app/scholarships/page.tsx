import { cookies } from "next/headers";
import { getRuntimeDb, withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary, normalizeLocale } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import {
  ScholarshipsView,
  type ScholarshipItem,
} from "@/components/opportunities/ScholarshipsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scholarships" };

export default async function ScholarshipsPage() {
  const session = await getVerifiedSession();
  const cookieStore = await cookies();
  const fallbackLocale = normalizeLocale(
    cookieStore.get("margam_locale")?.value
  );
  const allowSamples = isSampleAllowed();

  let locale = fallbackLocale;
  let items: ScholarshipItem[] = [];

  if (session) {
    const data = await withStudentContext(session.userId, async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { preferredLocale: true },
      });
      const loc = profile?.preferredLocale ?? fallbackLocale;

      const rows = await tx.scholarship.findMany({
        where: {
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        include: {
          tracking: { where: { userId: session.userId } },
        },
        orderBy: [{ closesAt: "asc" }, { createdAt: "desc" }],
      });

      return { loc, rows };
    });
    locale = data.loc;
    items = data.rows.map((r) => ({
      id: r.id,
      title: locale === "te" ? r.titleTe : r.titleEn,
      sponsor: r.sponsor,
      states: r.states,
      level: r.level,
      awardTerms: r.awardTerms,
      eligibility: r.eligibility,
      documents: r.documents,
      deadlineKind: r.deadlineKind,
      closesAt: r.closesAt ? r.closesAt.toISOString() : null,
      applicationUrl: r.applicationUrl,
      sourceTitle: r.sourceTitle,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      isSample: r.isSample,
      saved: r.tracking[0]?.saved ?? false,
      applied: r.tracking[0]?.applied ?? false,
    }));
  } else {
    const db = getRuntimeDb();
    const rows = await db.scholarship.findMany({
      where: {
        status: "PUBLISHED",
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: [{ closesAt: "asc" }, { createdAt: "desc" }],
    });
    items = rows.map((r) => ({
      id: r.id,
      title: locale === "te" ? r.titleTe : r.titleEn,
      sponsor: r.sponsor,
      states: r.states,
      level: r.level,
      awardTerms: r.awardTerms,
      eligibility: r.eligibility,
      documents: r.documents,
      deadlineKind: r.deadlineKind,
      closesAt: r.closesAt ? r.closesAt.toISOString() : null,
      applicationUrl: r.applicationUrl,
      sourceTitle: r.sourceTitle,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      isSample: r.isSample,
      saved: false,
      applied: false,
    }));
  }

  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict}>
      <ScholarshipsView items={items} signedIn={Boolean(session)} />
    </AppShell>
  );
}
