import { describe, expect, it } from "vitest";
import { getTargetDifficulty, pickAdaptiveQuestion } from "@/lib/daily-service";

describe("Adaptive Daily Question Selector", () => {
  const candidates = [
    { id: "q-easy", difficulty: "Easy" },
    { id: "q-mod", difficulty: "Moderate" },
    { id: "q-hard", difficulty: "Hard" },
  ];

  it("maps student accuracy to Easy / Moderate / Hard", () => {
    expect(getTargetDifficulty(0, 0)).toBe("Easy");
    expect(getTargetDifficulty(2, 10)).toBe("Easy");
    expect(getTargetDifficulty(6, 10)).toBe("Moderate");
    expect(getTargetDifficulty(9, 10)).toBe("Hard");
  });

  it("picks an unused question matching target difficulty", () => {
    expect(
      pickAdaptiveQuestion(candidates, new Set(), 9, 10)?.id
    ).toBe("q-hard");
    expect(
      pickAdaptiveQuestion(candidates, new Set(["q-hard"]), 9, 10)?.id
    ).toBe("q-easy");
  });
});
