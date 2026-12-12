import { NextResponse } from "next/server";
import { z } from "zod";
import { withStudentContext } from "@/lib/db";
import { getVerifiedSession } from "@/lib/security";

const suspendSchema = z.object({
  cardId: z.string().min(1),
  isSuspended: z.boolean(),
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

  const parsed = suspendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  try {
    const now = new Date();
    const updated = await withStudentContext(session.userId, async (tx) => {
      return tx.flashcardSchedule.upsert({
        where: {
          userId_cardId: {
            userId: session.userId,
            cardId: parsed.data.cardId,
          },
        },
        update: {
          isSuspended: parsed.data.isSuspended,
        },
        create: {
          userId: session.userId,
          cardId: parsed.data.cardId,
          due: now,
          stability: 0,
          difficulty: 0,
          elapsedDays: 0,
          scheduledDays: 0,
          state: 0,
          isSuspended: parsed.data.isSuspended,
        },
      });
    });

    return NextResponse.json({ isSuspended: updated.isSuspended });
  } catch {
    return NextResponse.json(
      { error: "Unable to update card status." },
      { status: 500 }
    );
  }
}
