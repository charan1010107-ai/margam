import { describe, expect, it } from "vitest";
import { getSyllabusUnitMeta } from "@/lib/eapcet-syllabus";

describe("getSyllabusUnitMeta", () => {
  it("maps all 34 Mathematics chapters into 6 official units in order", () => {
    expect(getSyllabusUnitMeta("lesson-math-01", "MATHS").unitLabelEn).toBe(
      "Algebra"
    );
    expect(getSyllabusUnitMeta("lesson-math-10", "MATHS").unitLabelEn).toBe(
      "Algebra"
    );
    expect(getSyllabusUnitMeta("lesson-math-11", "MATHS").unitLabelEn).toBe(
      "Trigonometry"
    );
    expect(getSyllabusUnitMeta("lesson-math-16", "MATHS").unitLabelEn).toBe(
      "Vector Algebra"
    );
    expect(getSyllabusUnitMeta("lesson-math-19", "MATHS").unitLabelEn).toBe(
      "Probability"
    );
    expect(getSyllabusUnitMeta("lesson-math-22", "MATHS").unitLabelEn).toBe(
      "Coordinate Geometry"
    );
    expect(getSyllabusUnitMeta("lesson-math-30", "MATHS").unitLabelEn).toBe(
      "Calculus"
    );
    expect(getSyllabusUnitMeta("lesson-math-34", "MATHS").lessonOrder).toBe(34);
  });

  it("maps Physics (30) and Chemistry (26) chapters into 1st & 2nd Year Intermediate", () => {
    expect(getSyllabusUnitMeta("lesson-phys-14", "PHYSICS").unitLabelEn).toBe(
      "1st Year Intermediate"
    );
    expect(getSyllabusUnitMeta("lesson-phys-15", "PHYSICS").unitLabelEn).toBe(
      "2nd Year Intermediate"
    );
    expect(getSyllabusUnitMeta("lesson-chem-13", "CHEMISTRY").unitLabelEn).toBe(
      "1st Year Intermediate"
    );
    expect(getSyllabusUnitMeta("lesson-chem-14", "CHEMISTRY").unitLabelEn).toBe(
      "2nd Year Intermediate"
    );
  });
});
