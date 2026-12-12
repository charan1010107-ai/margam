import { cookies } from "next/headers";
import { getRuntimeDb, withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary, normalizeLocale } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import {
  ExploreView,
  type EventItem,
} from "@/components/opportunities/ExploreView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Events & Workshops" };

export default async function ExplorePage() {
  const session = await getVerifiedSession();
  const cookieStore = await cookies();
  const fallbackLocale = normalizeLocale(
    cookieStore.get("margam_locale")?.value
  );
  const allowSamples = isSampleAllowed();
  const now = new Date();

  let locale = fallbackLocale;
  let interests: string[] = [];
  let preferredDistrict: string | null = null;
  let items: EventItem[] = [];

  if (session) {
    const data = await withStudentContext(session.userId, async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: {
          preferredLocale: true,
          interests: true,
          district: true,
        },
      });
      const rows = await tx.eventListing.findMany({
        where: {
          status: "PUBLISHED",
          isCanceled: false,
          endsAt: { gte: now },
          ...(allowSamples ? {} : { isSample: false }),
        },
        include: {
          tracking: { where: { userId: session.userId } },
        },
        orderBy: { startsAt: "asc" },
      });
      return { profile, rows };
    });

    locale = data.profile?.preferredLocale ?? fallbackLocale;
    interests = data.profile?.interests ?? [];
    preferredDistrict = data.profile?.district ?? null;

    items = data.rows.map((r) => {
      const matchedTag = r.tags.find((t) => interests.includes(t)) ?? null;
      const districtMatch =
        preferredDistrict &&
        r.district &&
        r.district.toLowerCase() === preferredDistrict.toLowerCase();
      const matchReason = matchedTag
        ? `Because you selected ${matchedTag}`
        : districtMatch
          ? `In ${r.district}`
          : null;

      return {
        id: r.id,
        title: locale === "te" ? r.titleTe : r.titleEn,
        organizer: r.organizer,
        type: r.type,
        tags: r.tags,
        ageRules: r.ageRules,
        mode: r.mode,
        district: r.district,
        venue: r.venue,
        startsAt: r.startsAt.toISOString(),
        endsAt: r.endsAt.toISOString(),
        timezone: r.timezone,
        feeTerms: r.feeTerms,
        registrationUrl: r.registrationUrl,
        sourceTitle: r.sourceTitle,
        verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
        isSample: r.isSample,
        changeNote: r.changeNote,
        saved: r.tracking[0]?.saved ?? false,
        reportedSuspicious: r.tracking[0]?.reportedSuspicious ?? false,
        matchReason,
      };
    });

    // Rank matching interests/district first, then nearest date
    items.sort((a, b) => {
      const scoreA = a.matchReason ? 1 : 0;
      const scoreB = b.matchReason ? 1 : 0;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return a.startsAt.localeCompare(b.startsAt);
    });
  } else {
    const db = getRuntimeDb();
    const rows = await db.eventListing.findMany({
      where: {
        status: "PUBLISHED",
        isCanceled: false,
        endsAt: { gte: now },
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: { startsAt: "asc" },
    });
    items = rows.map((r) => ({
      id: r.id,
      title: locale === "te" ? r.titleTe : r.titleEn,
      organizer: r.organizer,
      type: r.type,
      tags: r.tags,
      ageRules: r.ageRules,
      mode: r.mode,
      district: r.district,
      venue: r.venue,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      timezone: r.timezone,
      feeTerms: r.feeTerms,
      registrationUrl: r.registrationUrl,
      sourceTitle: r.sourceTitle,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      isSample: r.isSample,
      changeNote: r.changeNote,
      saved: false,
      reportedSuspicious: false,
      matchReason: null,
    }));
  }

  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict}>
      <ExploreView items={items} signedIn={Boolean(session)} />
    </AppShell>
  );
}
