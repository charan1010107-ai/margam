import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { getAuthDb, withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const deleteSchema = z.object({
  password: z.string().min(1),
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

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Password confirmation is required." },
      { status: 400 }
    );
  }

  // Reauthenticate via Better Auth before destructive deletion
  try {
    const auth = getAuth();
    const verified = await auth.api.signInEmail({
      body: {
        email: session.email,
        password: parsed.data.password,
      },
    });
    if (!verified?.user?.id || verified.user.id !== session.userId) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Incorrect password." },
      { status: 403 }
    );
  }

  try {
    // Clean up student-owned RLS tables first, then cascade-delete User
    await withStudentContext(session.userId, async (tx) => {
      await tx.dailyAssignment.deleteMany({ where: { userId: session.userId } });
      await tx.testAttempt.deleteMany({ where: { userId: session.userId } });
      await tx.flashcardSchedule.deleteMany({
        where: { userId: session.userId },
      });
      await tx.flashcardReviewLog.deleteMany({
        where: { userId: session.userId },
      });
      await tx.playlistProgress.deleteMany({ where: { userId: session.userId } });
      await tx.studentScholarshipTracking.deleteMany({
        where: { userId: session.userId },
      });
      await tx.studentEventTracking.deleteMany({
        where: { userId: session.userId },
      });
      await tx.studentDayActivity.deleteMany({
        where: { userId: session.userId },
      });
      await tx.questionBookmark.deleteMany({ where: { userId: session.userId } });
      await tx.questionReport.deleteMany({ where: { userId: session.userId } });
    });

    const authDb = getAuthDb();
    await authDb.user.delete({ where: { id: session.userId } });

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete account right now." },
      { status: 500 }
    );
  }
}
