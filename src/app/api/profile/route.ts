import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

export const dynamic = "force-dynamic";

const profilePatchSchema = z.object({
  nickname: z.string().trim().max(40).nullable().optional(),
  preferredLocale: z.enum(["en", "te"]).optional(),
  themePreference: z.enum(["system", "light", "dark"]).optional(),
  examTarget: z.enum(["AP", "TG", "BOTH"]).optional(),
  targetYear: z.number().int().min(2026).max(2030).nullable().optional(),
  studyStage: z
    .enum(["INTER_1", "INTER_2", "REPEAT", "OTHER"])
    .nullable()
    .optional(),
  dailySubjects: z
    .array(z.enum(["MATHS", "PHYSICS", "CHEMISTRY"]))
    .min(1)
    .max(3)
    .optional(),
  difficultTopics: z.array(z.string().trim().max(80)).max(20).optional(),
  studyMinutes: z.number().int().min(10).max(360).nullable().optional(),
  preferredVideoLang: z.enum(["en", "te", "both"]).nullable().optional(),
  interests: z.array(z.string().trim().max(40)).max(12).optional(),
  district: z.string().trim().max(60).nullable().optional(),
  onboardingStep: z.number().int().min(1).max(5).optional(),
  onboardingCompleted: z.boolean().optional(),
  voiceOptIn: z.boolean().optional(),
  voiceSpeed: z.number().min(0.75).max(1.5).optional(),
});

export async function GET() {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const profile = await withStudentContext(session.userId, async (tx) => {
      const existing = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
      });
      if (existing) return existing;

      return tx.studentProfile.create({
        data: {
          userId: session.userId,
          preferredLocale: "en",
          consentStatus: "PENDING_AGE_GATE",
        },
      });
    });

    return NextResponse.json({
      profile,
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        emailVerified: session.emailVerified,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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

  const parsed = profilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile update.", details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const result = await withStudentContext(session.userId, async (tx) => {
      const current = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
      });

      if (!current) {
        return { error: "Profile not found.", status: 404 as const };
      }

      // Enforce consent gate: minors without verified guardian approval or revoked users
      // cannot persist personal study plans or onboarding data.
      if (
        current.consentStatus === "PENDING_AGE_GATE" ||
        current.consentStatus === "PENDING_GUARDIAN" ||
        current.consentStatus === "REVOKED"
      ) {
        return {
          error:
            "Guardian approval or active consent is required before saving personal study data.",
          status: 403 as const,
          consentStatus: current.consentStatus,
        };
      }

      const updated = await tx.studentProfile.update({
        where: { userId: session.userId },
        data: parsed.data,
      });

      return { profile: updated, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error, consentStatus: result.consentStatus },
        { status: result.status }
      );
    }

    return NextResponse.json({ profile: result.profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to save profile." },
      { status: 500 }
    );
  }
}
