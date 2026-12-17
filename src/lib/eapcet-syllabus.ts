import type { Subject } from "@prisma/client";

export interface SyllabusUnitMeta {
  unitKey: string;
  unitLabelEn: string;
  unitLabelTe: string;
  unitOrder: number;
  lessonOrder: number;
}

const DEFAULT_META: SyllabusUnitMeta = {
  unitKey: "general",
  unitLabelEn: "Practice Drills",
  unitLabelTe: "అభ్యాస పరీక్షలు",
  unitOrder: 99,
  lessonOrder: 999,
};

/**
 * Maps seeded TS/AP EAPCET chapter externalIds (lesson-math-01..34, lesson-phys-01..30,
 * lesson-chem-01..26) to their official syllabus unit/year and order.
 */
export function getSyllabusUnitMeta(
  externalId: string,
  subject: Subject | null
): SyllabusUnitMeta {
  const match = /^lesson-(math|phys|chem)-(\d+)$/.exec(externalId);
  if (!match) {
    if (subject === "MATHS") {
      return {
        unitKey: "math-other",
        unitLabelEn: "Mathematics Drills",
        unitLabelTe: "గణితం అభ్యాసాలు",
        unitOrder: 90,
        lessonOrder: 999,
      };
    }
    if (subject === "PHYSICS") {
      return {
        unitKey: "phys-other",
        unitLabelEn: "Physics Drills",
        unitLabelTe: "భౌతిక శాస్త్రం అభ్యాసాలు",
        unitOrder: 90,
        lessonOrder: 999,
      };
    }
    if (subject === "CHEMISTRY") {
      return {
        unitKey: "chem-other",
        unitLabelEn: "Chemistry Drills",
        unitLabelTe: "రసాయన శాస్త్రం అభ్యాసాలు",
        unitOrder: 90,
        lessonOrder: 999,
      };
    }
    return DEFAULT_META;
  }

  const [, code, numStr] = match;
  if (!code || !numStr) return DEFAULT_META;
  const num = Number.parseInt(numStr, 10);

  if (code === "math") {
    if (num <= 10) {
      return {
        unitKey: "math-algebra",
        unitLabelEn: "Algebra",
        unitLabelTe: "బీజగణితం",
        unitOrder: 1,
        lessonOrder: num,
      };
    }
    if (num <= 15) {
      return {
        unitKey: "math-trigonometry",
        unitLabelEn: "Trigonometry",
        unitLabelTe: "త్రికోణమితి",
        unitOrder: 2,
        lessonOrder: num,
      };
    }
    if (num <= 18) {
      return {
        unitKey: "math-vectors",
        unitLabelEn: "Vector Algebra",
        unitLabelTe: "సదిశ బీజగణితం",
        unitOrder: 3,
        lessonOrder: num,
      };
    }
    if (num <= 21) {
      return {
        unitKey: "math-probability",
        unitLabelEn: "Probability",
        unitLabelTe: "సంభావ్యత",
        unitOrder: 4,
        lessonOrder: num,
      };
    }
    if (num <= 29) {
      return {
        unitKey: "math-coordinate",
        unitLabelEn: "Coordinate Geometry",
        unitLabelTe: "నిరూపక జ్యామితి",
        unitOrder: 5,
        lessonOrder: num,
      };
    }
    return {
      unitKey: "math-calculus",
      unitLabelEn: "Calculus",
      unitLabelTe: "కలనగణితం",
      unitOrder: 6,
      lessonOrder: num,
    };
  }

  if (code === "phys") {
    if (num <= 14) {
      return {
        unitKey: "phys-year-1",
        unitLabelEn: "1st Year Intermediate",
        unitLabelTe: "మొదటి సంవత్సరం",
        unitOrder: 1,
        lessonOrder: num,
      };
    }
    return {
      unitKey: "phys-year-2",
      unitLabelEn: "2nd Year Intermediate",
      unitLabelTe: "రెండవ సంవత్సరం",
      unitOrder: 2,
      lessonOrder: num,
    };
  }

  // chem
  if (num <= 13) {
    return {
      unitKey: "chem-year-1",
      unitLabelEn: "1st Year Intermediate",
      unitLabelTe: "మొదటి సంవత్సరం",
      unitOrder: 1,
      lessonOrder: num,
    };
  }
  return {
    unitKey: "chem-year-2",
    unitLabelEn: "2nd Year Intermediate",
    unitLabelTe: "రెండవ సంవత్సరం",
    unitOrder: 2,
    lessonOrder: num,
  };
}
