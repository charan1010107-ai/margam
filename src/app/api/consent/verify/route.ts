import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthDb } from "@/lib/db";
import { hashToken } from "@/lib/security";

const verifySchema = z.object({
  token: z.string().min(10),
  decision: z.enum(["approve", "decline"]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification payload." }, { status: 400 });
  }

  const tokenHash = hashToken(parsed.data.token);
  const authDb = getAuthDb();

  try {
    const result = await authDb.$transaction(async (tx) => {
      const req = await tx.guardianConsentRequest.findUnique({
        where: { tokenHash },
      });

      if (!req) {
        return { error: "Invalid or unknown approval link.", status: 404 as const };
      }
      if (req.status !== "PENDING") {
        return {
          error: "This approval link has already been used or revoked.",
          status: 410 as const,
        };
      }
      if (req.expiresAt.getTime() < Date.now()) {
        await tx.guardianConsentRequest.update({
          where: { id: req.id },
          data: { status: "EXPIRED" },
        });
        return {
          error: "This approval link has expired. Ask the student to send a new request.",
          status: 410 as const,
        };
      }

      const now = new Date();
      if (parsed.data.decision === "approve") {
        await tx.guardianConsentRequest.update({
          where: { id: req.id },
          data: { status: "APPROVED", approvedAt: now },
        });
        await tx.studentProfile.update({
          where: { userId: req.userId },
          data: {
            consentStatus: "APPROVED",
            consentPolicyVersion: req.policyVersion,
            consentScope: req.scope,
            consentGrantedAt: now,
            consentRevokedAt: null,
          },
        });
        return { status: 200 as const, consentStatus: "APPROVED" };
      }

      await tx.guardianConsentRequest.update({
        where: { id: req.id },
        data: { status: "REVOKED", revokedAt: now },
      });
      await tx.studentProfile.update({
        where: { userId: req.userId },
        data: {
          consentStatus: "REVOKED",
          consentRevokedAt: now,
        },
      });
      return { status: 200 as const, consentStatus: "REVOKED" };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ consentStatus: result.consentStatus });
  } catch {
    return NextResponse.json(
      { error: "Unable to process guardian verification." },
      { status: 500 }
    );
  }
}
