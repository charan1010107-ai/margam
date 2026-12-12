import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const ageGateSchema = z.object({
  ageBand: z.enum(["UNDER_18", "ADULT_18_PLUS"]),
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

  const parsed = ageGateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid age band." }, { status: 400 });
  }

  const isAdult = parsed.data.ageBand === "ADULT_18_PLUS";

  try {
    const profile = await withStudentContext(session.userId, async (tx) => {
      return tx.studentProfile.upsert({
        where: { userId: session.userId },
        update: {
          ageBand: parsed.data.ageBand,
          consentStatus: isAdult ? "NOT_REQUIRED" : "PENDING_GUARDIAN",
          consentPolicyVersion: "2026-12-v1",
          consentScope: "study_profile_and_progress",
          consentGrantedAt: isAdult ? new Date() : null,
          consentRevokedAt: null,
        },
        create: {
          userId: session.userId,
          ageBand: parsed.data.ageBand,
          consentStatus: isAdult ? "NOT_REQUIRED" : "PENDING_GUARDIAN",
          consentPolicyVersion: "2026-12-v1",
          consentScope: "study_profile_and_progress",
          consentGrantedAt: isAdult ? new Date() : null,
        },
      });
    });

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to record age band." },
      { status: 500 }
    );
  }
}
