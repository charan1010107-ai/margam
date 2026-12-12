import { describe, expect, it } from "vitest";
import { scheduleCardWithFsrs } from "@/lib/fsrs-service";

describe("Stage 5 | ts-fsrs scheduling", () => {
  it("schedules a new card forward with distinct due dates for Again vs Easy", () => {
    const now = new Date("2026-12-12T10:00:00Z");

    const againRes = scheduleCardWithFsrs(null, 1, now);
    const easyRes = scheduleCardWithFsrs(null, 4, now);

    expect(againRes.beforeState).toBe(0);
    expect(easyRes.beforeState).toBe(0);
    expect(easyRes.nextCard.due.getTime()).toBeGreaterThan(
      againRes.nextCard.due.getTime()
    );
    expect(easyRes.nextCard.reps).toBe(1);
  });
});
