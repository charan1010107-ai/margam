import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const progressSchema = z.object({
  playlistId: z.string().min(1),
  saved: z.boolean().optional(),
  watched: z.boolean().optional(),
  mastered: z.boolean().optional(),
  lastVideoId: z.string().max(40).optional(),
  positionSeconds: z.number().int().min(0).max(86400).optional(),
});

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid progress payload." }, { status: 400 });
  }

  try {
    const progress = await withStudentContext(session.userId, async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
      });
      if (
        !profile ||
        profile.consentStatus === "PENDING_AGE_GATE" ||
        profile.consentStatus === "PENDING_GUARDIAN" ||
        profile.consentStatus === "REVOKED"
      ) {
        return { error: "Active consent required.", status: 403 as const };
      }

      const data = parsed.data;
      const record = await tx.playlistProgress.upsert({
        where: {
          userId_playlistId: {
            userId: session.userId,
            playlistId: data.playlistId,
          },
        },
        update: {
          ...(data.saved !== undefined ? { saved: data.saved } : {}),
          ...(data.watched !== undefined ? { watched: data.watched } : {}),
          ...(data.mastered !== undefined ? { mastered: data.mastered } : {}),
          ...(data.lastVideoId !== undefined
            ? { lastVideoId: data.lastVideoId }
            : {}),
          ...(data.positionSeconds !== undefined
            ? { positionSeconds: data.positionSeconds }
            : {}),
          lastWatchedAt: new Date(),
        },
        create: {
          userId: session.userId,
          playlistId: data.playlistId,
          saved: data.saved ?? false,
          watched: data.watched ?? false,
          mastered: data.mastered ?? false,
          lastVideoId: data.lastVideoId ?? null,
          positionSeconds: data.positionSeconds ?? 0,
          lastWatchedAt: new Date(),
        },
      });

      return { record, status: 200 as const };
    });

    if ("error" in progress) {
      return NextResponse.json(
        { error: progress.error },
        { status: progress.status }
      );
    }

    return NextResponse.json({ progress: progress.record });
  } catch {
    return NextResponse.json(
      { error: "Unable to save playlist progress." },
      { status: 500 }
    );
  }
}
