import { NextResponse } from "next/server";
import { getRuntimeDb } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import { buildEventIcs } from "@/lib/ics";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const allowSamples = isSampleAllowed();
  const db = getRuntimeDb();

  const event = await db.eventListing.findFirst({
    where: {
      id,
      status: "PUBLISHED",
      isCanceled: false,
      ...(allowSamples ? {} : { isSample: false }),
    },
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const ics = buildEventIcs({
    id: event.id,
    title: event.titleEn,
    organizer: event.organizer,
    venue: event.venue,
    mode: event.mode,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    timezone: event.timezone,
    registrationUrl: event.registrationUrl,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="margam-event-${event.id}.ics"`,
    },
  });
}
