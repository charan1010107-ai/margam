import { describe, expect, it } from "vitest";
import { computeStreak } from "@/lib/ist";

describe("computeStreak with registrationIstDate", () => {
  it("marks days before registration and ignores pre-registration dates", () => {
    const summary = computeStreak(
      ["2026-12-10", "2026-12-16", "2026-12-17"],
      "2026-12-17",
      "2026-12-15"
    );

    expect(summary.current).toBe(2);
    expect(summary.longest).toBe(2);
    expect(summary.registrationIstDate).toBe("2026-12-15");
    expect(summary.last30Days).toHaveLength(30);

    const dec14 = summary.last7Days.find((d) => d.istDate === "2026-12-14");
    const dec15 = summary.last7Days.find((d) => d.istDate === "2026-12-15");
    const dec17 = summary.last7Days.find((d) => d.istDate === "2026-12-17");

    expect(dec14?.beforeRegistration).toBe(true);
    expect(dec15?.beforeRegistration).toBe(false);
    expect(dec17?.isToday).toBe(true);
    expect(dec17?.completed).toBe(true);
  });
});
