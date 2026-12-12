import { describe, expect, it } from "vitest";
import { computeStreak, getIstDateString } from "@/lib/ist";

describe("IST date & streak calculation", () => {
  it("derives Asia/Kolkata dates across 23:59 to 00:00 IST boundary", () => {
    // 2026-12-11 18:29:00 UTC === 2026-12-11 23:59:00 IST
    const beforeMidnightIst = new Date("2026-12-11T18:29:00Z");
    // 2026-12-11 18:30:00 UTC === 2026-12-12 00:00:00 IST
    const atMidnightIst = new Date("2026-12-11T18:30:00Z");

    expect(getIstDateString(beforeMidnightIst)).toBe("2026-12-11");
    expect(getIstDateString(atMidnightIst)).toBe("2026-12-12");
  });

  it("keeps yesterday's streak current until today ends and resets on missed full day", () => {
    const yesterdayActive = computeStreak(
      ["2026-12-09", "2026-12-10"],
      "2026-12-11"
    );
    expect(yesterdayActive.current).toBe(2);
    expect(yesterdayActive.longest).toBe(2);

    const missedFullDay = computeStreak(
      ["2026-12-08", "2026-12-09"],
      "2026-12-11"
    );
    expect(missedFullDay.current).toBe(0);
    expect(missedFullDay.longest).toBe(2);
  });
});
