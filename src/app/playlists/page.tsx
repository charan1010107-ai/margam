import { redirect } from "next/navigation";
import { withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import {
  PlaylistsView,
  type PlaylistItem,
} from "@/components/playlists/PlaylistsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Playlists" };

export default async function PlaylistsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; chapter?: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fplaylists");
  }

  const sp = await searchParams;
  const initialSubject =
    sp.subject === "MATHS" || sp.subject === "PHYSICS" || sp.subject === "CHEMISTRY"
      ? sp.subject
      : "ALL";
  const initialSearch = sp.chapter?.trim() ?? "";

  const allowSamples = isSampleAllowed();

  const data = await withStudentContext(session.userId, async (tx) => {
    const [profile, raw] = await Promise.all([
      tx.studentProfile.findUnique({
        where: { userId: session.userId },
        select: { preferredLocale: true, consentStatus: true },
      }),
      tx.playlist.findMany({
        where: {
          status: "PUBLISHED",
          ...(allowSamples ? {} : { isSample: false }),
        },
        include: {
          progress: {
            where: { userId: session.userId },
          },
        },
        orderBy: [{ subject: "asc" }, { createdAt: "asc" }],
      }),
    ]);
    const locale = profile?.preferredLocale ?? "en";
    const consentActive =
      profile?.consentStatus === "NOT_REQUIRED" ||
      profile?.consentStatus === "APPROVED";

    const playlists: PlaylistItem[] = raw.map((p) => {
      const prog = p.progress[0] ?? null;
      return {
        id: p.id,
        subject: p.subject,
        chapter: locale === "te" ? p.chapterTe : p.chapterEn,
        title: locale === "te" ? p.titleTe : p.titleEn,
        creator: p.creator,
        medium: p.medium,
        youtubeId: p.youtubeId,
        youtubeUrl: p.youtubeUrl,
        durationMinutes: p.durationMinutes,
        sourceTitle: p.sourceTitle,
        embedCheckedAt: p.embedCheckedAt.toISOString(),
        isSample: p.isSample,
        saved: prog?.saved ?? false,
        watched: prog?.watched ?? false,
        mastered: prog?.mastered ?? false,
        positionSeconds: prog?.positionSeconds ?? 0,
      };
    });

    return { locale, consentActive, playlists };
  });

  const dict = getDictionary(data.locale);

  return (
    <AppShell locale={data.locale} dict={dict}>
      <PlaylistsView
        playlists={data.playlists}
        consentActive={data.consentActive}
        initialSubject={initialSubject}
        initialSearch={initialSearch}
      />
    </AppShell>
  );
}
