import { NextResponse } from "next/server";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const exported = await withStudentContext(session.userId, async (tx) => {
    const [
      profile,
      dayActivities,
      dailyAssignments,
      testAttempts,
      flashcardSchedules,
      flashcardReviewLogs,
      playlistProgress,
      scholarshipTracking,
      eventTracking,
    ] = await Promise.all([
      tx.studentProfile.findUnique({ where: { userId: session.userId } }),
      tx.studentDayActivity.findMany({ where: { userId: session.userId } }),
      tx.dailyAssignment.findMany({
        where: { userId: session.userId },
        include: { submission: true },
      }),
      tx.testAttempt.findMany({
        where: { userId: session.userId },
        include: { responses: true },
      }),
      tx.flashcardSchedule.findMany({ where: { userId: session.userId } }),
      tx.flashcardReviewLog.findMany({ where: { userId: session.userId } }),
      tx.playlistProgress.findMany({ where: { userId: session.userId } }),
      tx.studentScholarshipTracking.findMany({
        where: { userId: session.userId },
      }),
      tx.studentEventTracking.findMany({ where: { userId: session.userId } }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      account: {
        id: session.userId,
        name: session.name,
        email: session.email,
      },
      profile,
      dayActivities,
      dailyAssignments,
      testAttempts,
      flashcardSchedules,
      flashcardReviewLogs,
      playlistProgress,
      scholarshipTracking,
      eventTracking,
    };
  });

  return new NextResponse(JSON.stringify(exported, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="margam-data-export.json"',
    },
  });
}
