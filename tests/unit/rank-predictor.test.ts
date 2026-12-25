import { describe, expect, it } from "vitest";
import { predictEapcetRank } from "@/lib/rank-predictor";

describe("predictEapcetRank", () => {
  it("maps 160-mark full mock scores to expected EAPCET rank bands and milestones", () => {
    const res = predictEapcetRank({
      score: 88,
      maxScore: 160,
      subjectStats: [
        { subject: "MATHS", correct: 42, incorrect: 28, skipped: 10, total: 80 },
        { subject: "PHYSICS", correct: 22, incorrect: 12, skipped: 6, total: 40 },
        { subject: "CHEMISTRY", correct: 24, incorrect: 10, skipped: 6, total: 40 },
      ],
    });

    expect(res.isProjected).toBe(false);
    expect(res.normalizedScore160).toBe(88);
    expect(res.rankBand).toBe("~1 – 3,700");
    expect(res.qualified).toBe(true);
    expect(res.nextMilestoneScore).toBe(100);
    expect(res.marksNeededForNext).toBe(12);
    expect(res.bestBoostSubject).toBe("MATHS");
    expect(res.bestBoostPotential).toBe(38);
  });

  it("projects chapter/subject tests onto the 160-mark EAPCET scale", () => {
    const res = predictEapcetRank({
      score: 15,
      maxScore: 20,
      subjectStats: [
        { subject: "PHYSICS", correct: 15, incorrect: 5, skipped: 0, total: 20 },
      ],
    });

    expect(res.isProjected).toBe(true);
    expect(res.normalizedScore160).toBe(120);
    expect(res.rankBand).toBe("~1 – 3,700");
    expect(res.qualified).toBe(true);
  });

  it("flags scores below 40/160 as below the 25% qualifying mark", () => {
    const res = predictEapcetRank({
      score: 32,
      maxScore: 160,
      subjectStats: [],
    });

    expect(res.qualified).toBe(false);
    expect(res.nextMilestoneScore).toBe(40);
    expect(res.marksNeededForNext).toBe(8);
  });
});
