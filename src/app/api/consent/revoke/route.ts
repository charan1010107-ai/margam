import { NextResponse } from "next/server";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

export async function POST() {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    const profile = await withStudentContext(session.userId, async (tx) => {
      await tx.guardianConsentRequest.updateMany({
        where: { userId: session.userId, status: { in: ["PENDING", "APPROVED"] } },
        data: { status: "REVOKED", revokedAt: now },
      });

      return tx.studentProfile.update({
        where: { userId: session.userId },
        data: {
          consentStatus: "REVOKED",
          consentRevokedAt: now,
        },
      });
    });

    return NextResponse.json({ consentStatus: profile.consentStatus });
  } catch {
    return NextResponse.json(
      { error: "Unable to revoke consent." },
      { status: 500 }
    );
  }
}
