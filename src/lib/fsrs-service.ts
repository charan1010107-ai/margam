import { Prisma } from "@prisma/client";
import {
  createEmptyCard,
  fsrs,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import { getIstDateString } from "@/lib/ist";

const scheduler = fsrs();

export interface StoredScheduleSnapshot {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: Date | null;
}

export function mapRatingToGrade(rating: 1 | 2 | 3 | 4): Grade {
  switch (rating) {
    case 1:
      return Rating.Again;
    case 2:
      return Rating.Hard;
    case 3:
      return Rating.Good;
    case 4:
      return Rating.Easy;
  }
}

export function scheduleCardWithFsrs(
  existing: StoredScheduleSnapshot | null,
  rating: 1 | 2 | 3 | 4,
  now: Date
): { beforeState: number; nextCard: Card } {
  const baseCard: Card = existing
    ? {
        due: existing.due,
        stability: existing.stability,
        difficulty: existing.difficulty,
        elapsed_days: existing.elapsedDays,
        scheduled_days: existing.scheduledDays,
        reps: existing.reps,
        lapses: existing.lapses,
        state: existing.state as State,
        last_review: existing.lastReview ?? undefined,
        learning_steps: 0,
      }
    : createEmptyCard(now);

  const grade = mapRatingToGrade(rating);
  const scheduling = scheduler.repeat(baseCard, now);
  const next = scheduling[grade].card;

  return {
    beforeState: Number(baseCard.state),
    nextCard: next,
  };
}

export async function submitFlashcardReviewAtomic(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    cardId: string;
    rating: 1 | 2 | 3 | 4;
    clientMutationId: string;
    now: Date;
  }
) {
  const { userId, cardId, rating, clientMutationId, now } = params;

  // Deduplicate retries using unique clientMutationId
  const existingLog = await tx.flashcardReviewLog.findUnique({
    where: { clientMutationId },
  });

  if (existingLog) {
    const schedule = await tx.flashcardSchedule.findUnique({
      where: { userId_cardId: { userId, cardId } },
    });
    return {
      deduplicated: true,
      schedule,
      log: existingLog,
    };
  }

  const currentSchedule = await tx.flashcardSchedule.findUnique({
    where: { userId_cardId: { userId, cardId } },
  });

  const { beforeState, nextCard } = scheduleCardWithFsrs(
    currentSchedule,
    rating,
    now
  );

  const schedule = await tx.flashcardSchedule.upsert({
    where: { userId_cardId: { userId, cardId } },
    update: {
      due: nextCard.due,
      stability: nextCard.stability,
      difficulty: nextCard.difficulty,
      elapsedDays: nextCard.elapsed_days,
      scheduledDays: nextCard.scheduled_days,
      reps: nextCard.reps,
      lapses: nextCard.lapses,
      state: Number(nextCard.state),
      lastReview: now,
    },
    create: {
      userId,
      cardId,
      due: nextCard.due,
      stability: nextCard.stability,
      difficulty: nextCard.difficulty,
      elapsedDays: nextCard.elapsed_days,
      scheduledDays: nextCard.scheduled_days,
      reps: nextCard.reps,
      lapses: nextCard.lapses,
      state: Number(nextCard.state),
      lastReview: now,
      isSuspended: false,
    },
  });

  const log = await tx.flashcardReviewLog.create({
    data: {
      userId,
      cardId,
      clientMutationId,
      rating,
      stateBefore: beforeState,
      stateAfter: Number(nextCard.state),
      dueAfter: nextCard.due,
      reviewedAt: now,
    },
  });

  // Rated review counts toward daily IST streak
  const istDate = getIstDateString(now);
  await tx.studentDayActivity.upsert({
    where: { userId_istDate: { userId, istDate } },
    update: {},
    create: {
      userId,
      istDate,
      sourceKind: "REVIEW",
    },
  });

  return {
    deduplicated: false,
    schedule,
    log,
  };
}
