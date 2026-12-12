import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const trackSchema = z.object({
  eventId: z.string().min(1),
  saved: z.boolean().optional(),
  reportedSuspicious: z.boolean().optional(),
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

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const record = await withStudentContext(session.userId, async (tx) => {
    return tx.studentEventTracking.upsert({
      where: {
        userId_eventId: {
          userId: session.userId,
          eventId: parsed.data.eventId,
        },
      },
      update: {
        ...(parsed.data.saved !== undefined ? { saved: parsed.data.saved } : {}),
        ...(parsed.data.reportedSuspicious !== undefined
          ? { reportedSuspicious: parsed.data.reportedSuspicious }
          : {}),
      },
      create: {
        userId: session.userId,
        eventId: parsed.data.eventId,
        saved: parsed.data.saved ?? false,
        reportedSuspicious: parsed.data.reportedSuspicious ?? false,
      },
    });
  });

  return NextResponse.json({ tracking: record });
}
