import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const reportSchema = z.object({
  questionId: z.string().min(1),
  reason: z.string().trim().min(3).max(300),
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

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report." }, { status: 400 });
  }

  try {
    await withStudentContext(session.userId, async (tx) => {
      await tx.questionReport.create({
        data: {
          userId: session.userId,
          questionId: parsed.data.questionId,
          reason: parsed.data.reason,
        },
      });
    });

    return NextResponse.json({ reported: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit report." },
      { status: 500 }
    );
  }
}
