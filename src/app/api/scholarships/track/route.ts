import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const trackSchema = z.object({
  scholarshipId: z.string().min(1),
  saved: z.boolean().optional(),
  applied: z.boolean().optional(),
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
    return tx.studentScholarshipTracking.upsert({
      where: {
        userId_scholarshipId: {
          userId: session.userId,
          scholarshipId: parsed.data.scholarshipId,
        },
      },
      update: {
        ...(parsed.data.saved !== undefined ? { saved: parsed.data.saved } : {}),
        ...(parsed.data.applied !== undefined
          ? { applied: parsed.data.applied }
          : {}),
      },
      create: {
        userId: session.userId,
        scholarshipId: parsed.data.scholarshipId,
        saved: parsed.data.saved ?? false,
        applied: parsed.data.applied ?? false,
      },
    });
  });

  return NextResponse.json({ tracking: record });
}
