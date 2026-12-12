import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthDb } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const reviewActionSchema = z.object({
  resourceType: z.enum(["scholarship", "event", "question"]),
  resourceId: z.string().min(1),
  action: z.enum(["approve", "reject", "withdraw"]),
});

const ALLOWED_ROLES = new Set(["admin", "reviewer", "editor"]);
const PUBLISH_ROLES = new Set(["admin", "reviewer"]);

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reviewActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action payload." }, { status: 400 });
  }

  const { resourceType, resourceId, action } = parsed.data;
  if (action === "approve" && !PUBLISH_ROLES.has(session.role)) {
    return NextResponse.json(
      { error: "Only reviewers or admins can approve items." },
      { status: 403 }
    );
  }

  const nextStatus =
    action === "approve"
      ? "PUBLISHED"
      : action === "reject"
        ? "DRAFT"
        : "ARCHIVED";

  const authDb = getAuthDb();
  const now = new Date();

  try {
    await authDb.$transaction(async (tx) => {
      if (resourceType === "scholarship") {
        await tx.scholarship.update({
          where: { id: resourceId },
          data: {
            status: nextStatus,
            ...(action === "approve"
              ? { verifiedAt: now, reviewerId: session.userId }
              : {}),
          },
        });
      } else if (resourceType === "event") {
        await tx.eventListing.update({
          where: { id: resourceId },
          data: {
            status: nextStatus,
            ...(action === "approve"
              ? { verifiedAt: now, reviewerId: session.userId }
              : {}),
          },
        });
      } else {
        await tx.question.update({
          where: { id: resourceId },
          data: {
            status: nextStatus,
            ...(action === "approve" ? { verifiedAt: now } : {}),
          },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: session.userId,
          actorRole: session.role,
          action,
          resourceType,
          resourceId,
          detailsJson: { nextStatus },
        },
      });
    });

    return NextResponse.json({ status: nextStatus });
  } catch {
    return NextResponse.json(
      { error: "Unable to process review action." },
      { status: 500 }
    );
  }
}
