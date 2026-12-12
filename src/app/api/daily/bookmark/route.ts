import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const bookmarkSchema = z.object({
  questionId: z.string().min(1),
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

  const parsed = bookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid questionId." }, { status: 400 });
  }

  try {
    const bookmarked = await withStudentContext(session.userId, async (tx) => {
      const existing = await tx.questionBookmark.findUnique({
        where: {
          userId_questionId: {
            userId: session.userId,
            questionId: parsed.data.questionId,
          },
        },
      });
      if (existing) {
        await tx.questionBookmark.delete({ where: { id: existing.id } });
        return false;
      }
      await tx.questionBookmark.create({
        data: {
          userId: session.userId,
          questionId: parsed.data.questionId,
        },
      });
      return true;
    });

    return NextResponse.json({ bookmarked });
  } catch {
    return NextResponse.json(
      { error: "Unable to update bookmark." },
      { status: 500 }
    );
  }
}
