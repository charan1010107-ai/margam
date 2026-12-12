import { describe, expect, it } from "vitest";
import { scoreAttempt, type QuestionOrderItem } from "@/lib/test-scoring";

const ORDER: QuestionOrderItem[] = [
  {
    questionId: "q1",
    version: 1,
    subject: "MATHS",
    chapterId: "matrices",
    chapterEn: "Matrices",
    chapterTe: "మాత్రికలు",
  },
  {
    questionId: "q2",
    version: 1,
    subject: "PHYSICS",
    chapterId: "kinematics",
    chapterEn: "Kinematics",
    chapterTe: "గతిశాస్త్రం",
  },
  {
    questionId: "q3",
    version: 1,
    subject: "CHEMISTRY",
    chapterId: "atomic",
    chapterEn: "Atomic Structure",
    chapterTe: "పరమాణు నిర్మాణం",
  },
  {
    questionId: "q4",
    version: 1,
    subject: "MATHS",
    chapterId: "calculus",
    chapterEn: "Calculus",
    chapterTe: "కలన గణితం",
  },
];

const KEYS = new Map<string, string>([
  ["q1", "a"],
  ["q2", "b"],
  ["q3", "c"],
  ["q4", "d"],
]);

describe("Stage 4 | Hand-calculated blueprint scoring", () => {
  it("scores Blueprint A (+1 / 0) accurately with skipped items", () => {
    const responses = new Map<string, string | null>([
      ["q1", "a"], // correct
      ["q2", "b"], // correct
      ["q3", null], // skipped
      ["q4", "a"], // incorrect
    ]);

    const res = scoreAttempt({
      blueprint: {
        marksPerCorrect: 1,
        negativeMarks: 0,
        durationMinutes: 180,
        countsBySubject: { MATHS: 2, PHYSICS: 1, CHEMISTRY: 1 },
      },
      questionOrder: ORDER,
      responsesByQuestionId: responses,
      correctOptionByQuestionId: KEYS,
    });

    expect(res.score).toBe(2);
    expect(res.maxScore).toBe(4);
    expect(res.attemptedCount).toBe(3);
    expect(res.skippedCount).toBe(1);
    expect(res.correctCount).toBe(2);
    expect(res.incorrectCount).toBe(1);
    expect(res.accuracyPercent).toBe(66.7);
  });

  it("scores Blueprint B (+4 / -1 negative marking) accurately", () => {
    const responses = new Map<string, string | null>([
      ["q1", "a"], // +4
      ["q2", "b"], // +4
      ["q3", "a"], // -1
      ["q4", null], // 0
    ]);

    const res = scoreAttempt({
      blueprint: {
        marksPerCorrect: 4,
        negativeMarks: 1,
        durationMinutes: 60,
        countsBySubject: { MATHS: 2, PHYSICS: 1, CHEMISTRY: 1 },
      },
      questionOrder: ORDER,
      responsesByQuestionId: responses,
      correctOptionByQuestionId: KEYS,
    });

    expect(res.score).toBe(7);
    expect(res.maxScore).toBe(16);
    expect(res.attemptedCount).toBe(3);
    expect(res.skippedCount).toBe(1);
    expect(res.correctCount).toBe(2);
    expect(res.incorrectCount).toBe(1);
    expect(res.accuracyPercent).toBe(66.7);
  });

  it("handles zero attempted questions without NaN accuracy", () => {
    const res = scoreAttempt({
      blueprint: {
        marksPerCorrect: 1,
        negativeMarks: 0,
        durationMinutes: 10,
        countsBySubject: { MATHS: 2, PHYSICS: 1, CHEMISTRY: 1 },
      },
      questionOrder: ORDER,
      responsesByQuestionId: new Map(),
      correctOptionByQuestionId: KEYS,
    });

    expect(res.score).toBe(0);
    expect(res.attemptedCount).toBe(0);
    expect(res.skippedCount).toBe(4);
    expect(res.accuracyPercent).toBeNull();
  });
});
