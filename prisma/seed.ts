import { PrismaClient, Subject, PublicationStatus, TestMode, ExamTarget } from "@prisma/client";

const connectionUrl =
  process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;

if (!connectionUrl) {
  throw new Error("DATABASE_URL or DIRECT_MIGRATION_URL is required to seed.");
}

const prisma = new PrismaClient({
  datasources: { db: { url: connectionUrl } },
});

const SAMPLE_PREVIEW_QUESTIONS = [
  {
    externalId: "sample-preview-maths-001",
    subject: Subject.MATHS,
    chapterEn: "Matrices & Determinants",
    chapterTe: "మాత్రికలు & నిర్ధారకాలు",
    difficulty: "Moderate",
    stemEn:
      "If $A = \\begin{pmatrix} 2 & 1 \\\\ 3 & 4 \\end{pmatrix}$, what is the value of $\\det(2A)$?",
    stemTe:
      "$A = \\begin{pmatrix} 2 & 1 \\\\ 3 & 4 \\end{pmatrix}$ అయితే, $\\det(2A)$ విలువ ఎంత?",
    optionsJson: [
      { id: "opt_a", textEn: "$10$", textTe: "$10$" },
      { id: "opt_b", textEn: "$20$", textTe: "$20$" },
      { id: "opt_c", textEn: "$5$", textTe: "$5$" },
      { id: "opt_d", textEn: "$40$", textTe: "$40$" },
    ],
    correctOptionId: "opt_b",
    explanationEn:
      "First find $\\det(A) = (2)(4) - (1)(3) = 8 - 3 = 5$. For an $n \\times n$ matrix ($n = 2$), $\\det(kA) = k^n \\det(A) = 2^2 \\times 5 = 20$.",
    explanationTe:
      "ముందుగా $\\det(A) = (2)(4) - (1)(3) = 8 - 3 = 5$. $2 \\times 2$ మాత్రికకు $\\det(kA) = k^2 \\det(A) = 2^2 \\times 5 = 20$.",
    sourceTitle: "Margam Internal Sample Fixture (Stage 1)",
    sourceUrl: "https://margam.local/fixtures/sample-preview",
    rightsBasis: "Original internal sample fixture",
  },
  {
    externalId: "sample-preview-physics-001",
    subject: Subject.PHYSICS,
    chapterEn: "Kinematics",
    chapterTe: "గతిశాస్త్రం",
    difficulty: "Easy",
    stemEn:
      "A ball is thrown vertically upward with speed $u = 20\\text{ m/s}$ ($g = 10\\text{ m/s}^2$). What is the maximum height reached?",
    stemTe:
      "ఒక బంతిని నిట్టనిలువుగా పైకి $u = 20\\text{ m/s}$ వేగంతో విసిరితే ($g = 10\\text{ m/s}^2$), అది చేరే గరిష్ట ఎత్తు ఎంత?",
    optionsJson: [
      { id: "opt_a", textEn: "$10\\text{ m}$", textTe: "$10\\text{ మీ}$" },
      { id: "opt_b", textEn: "$20\\text{ m}$", textTe: "$20\\text{ మీ}$" },
      { id: "opt_c", textEn: "$40\\text{ m}$", textTe: "$40\\text{ మీ}$" },
      { id: "opt_d", textEn: "$25\\text{ m}$", textTe: "$25\\text{ మీ}$" },
    ],
    correctOptionId: "opt_b",
    explanationEn:
      "At maximum height, final velocity $v = 0$. Using $v^2 = u^2 - 2gh$, we get $h = \\frac{u^2}{2g} = \\frac{20^2}{2 \\times 10} = \\frac{400}{20} = 20\\text{ m}$.",
    explanationTe:
      "గరిష్ట ఎత్తు వద్ద తుది వేగం $v = 0$. $v^2 = u^2 - 2gh$ సూత్రం నుండి $h = \\frac{u^2}{2g} = \\frac{400}{20} = 20\\text{ మీ}$.",
    sourceTitle: "Margam Internal Sample Fixture (Stage 1)",
    sourceUrl: "https://margam.local/fixtures/sample-preview",
    rightsBasis: "Original internal sample fixture",
  },
  {
    externalId: "sample-preview-chemistry-001",
    subject: Subject.CHEMISTRY,
    chapterEn: "Atomic Structure",
    chapterTe: "పరమాణు నిర్మాణం",
    difficulty: "Easy",
    stemEn:
      "How many radial nodes are present in a $3p$ orbital?",
    stemTe:
      "$3p$ ఆర్బిటాల్‌లో ఎన్ని రేడియల్ నోడ్‌లు (radial nodes) ఉంటాయి?",
    optionsJson: [
      { id: "opt_a", textEn: "$0$", textTe: "$0$" },
      { id: "opt_b", textEn: "$1$", textTe: "$1$" },
      { id: "opt_c", textEn: "$2$", textTe: "$2$" },
      { id: "opt_d", textEn: "$3$", textTe: "$3$" },
    ],
    correctOptionId: "opt_b",
    explanationEn:
      "The number of radial nodes is given by $n - l - 1$. For a $3p$ orbital, $n = 3$ and $l = 1$, so radial nodes $= 3 - 1 - 1 = 1$.",
    explanationTe:
      "రేడియల్ నోడ్‌ల సంఖ్య $= n - l - 1$. $3p$ ఆర్బిటాల్‌కు $n = 3$, $l = 1$ కాబట్టి $3 - 1 - 1 = 1$.",
    sourceTitle: "Margam Internal Sample Fixture (Stage 1)",
    sourceUrl: "https://margam.local/fixtures/sample-preview",
    rightsBasis: "Original internal sample fixture",
  },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to seed sample fixtures in production (NODE_ENV=production)."
    );
  }

  for (const item of SAMPLE_PREVIEW_QUESTIONS) {
    const upserted = await prisma.previewQuestion.upsert({
      where: { externalId: item.externalId },
      update: {
        subject: item.subject,
        chapterEn: item.chapterEn,
        chapterTe: item.chapterTe,
        difficulty: item.difficulty,
        stemEn: item.stemEn,
        stemTe: item.stemTe,
        optionsJson: item.optionsJson,
        sourceTitle: item.sourceTitle,
        sourceUrl: item.sourceUrl,
        rightsBasis: item.rightsBasis,
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
      create: {
        externalId: item.externalId,
        version: 1,
        subject: item.subject,
        chapterEn: item.chapterEn,
        chapterTe: item.chapterTe,
        difficulty: item.difficulty,
        stemEn: item.stemEn,
        stemTe: item.stemTe,
        optionsJson: item.optionsJson,
        sourceTitle: item.sourceTitle,
        sourceUrl: item.sourceUrl,
        rightsBasis: item.rightsBasis,
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
    });

    await prisma.previewQuestionKey.upsert({
      where: { questionId: upserted.id },
      update: {
        correctOptionId: item.correctOptionId,
        explanationEn: item.explanationEn,
        explanationTe: item.explanationTe,
      },
      create: {
        questionId: upserted.id,
        correctOptionId: item.correctOptionId,
        explanationEn: item.explanationEn,
        explanationTe: item.explanationTe,
      },
    });
  }

  console.log(
    `Seeded ${SAMPLE_PREVIEW_QUESTIONS.length} SAMPLE preview questions.`
  );
  await seedBankQuestions();
  await seedTestDefinitions();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

const SAMPLE_BANK_QUESTIONS = [
  {
    externalId: "sample-q-maths-001",
    examTags: ["AP", "TG", "BOTH"] as const,
    subject: Subject.MATHS,
    chapterId: "matrices",
    chapterEn: "Matrices & Determinants",
    chapterTe: "మాత్రికలు & నిర్ధారకాలు",
    difficulty: "Moderate",
    stemEn:
      "If $A = \\begin{pmatrix} 2 & 1 \\\\ 3 & 4 \\end{pmatrix}$, find $\\det(2A)$.",
    stemTe:
      "$A = \\begin{pmatrix} 2 & 1 \\\\ 3 & 4 \\end{pmatrix}$ అయితే, $\\det(2A)$ విలువ ఎంత?",
    optionsJson: [
      { id: "a", textEn: "$10$", textTe: "$10$" },
      { id: "b", textEn: "$20$", textTe: "$20$" },
      { id: "c", textEn: "$5$", textTe: "$5$" },
      { id: "d", textEn: "$40$", textTe: "$40$" },
    ],
    correctOptionId: "b",
    explanationEn:
      "$\\det(A) = 2(4) - 1(3) = 5$. Since $A$ is $2 \\times 2$, $\\det(2A) = 2^2 \\det(A) = 4 \\times 5 = 20$.",
    explanationTe:
      "$\\det(A) = 2(4) - 1(3) = 5$. $2 \\times 2$ మాత్రికకు $\\det(2A) = 2^2 \\det(A) = 20$.",
  },
  {
    externalId: "sample-q-physics-001",
    examTags: ["AP", "TG", "BOTH"] as const,
    subject: Subject.PHYSICS,
    chapterId: "kinematics",
    chapterEn: "Kinematics",
    chapterTe: "గతిశాస్త్రం",
    difficulty: "Easy",
    stemEn:
      "A ball is thrown vertically upward with $u = 20\\text{ m/s}$ ($g = 10\\text{ m/s}^2$). Maximum height is:",
    stemTe:
      "నిట్టనిలువుగా పైకి $u = 20\\text{ m/s}$ వేగంతో విసిరిన బంతి చేరే గరిష్ట ఎత్తు ($g = 10\\text{ m/s}^2$):",
    optionsJson: [
      { id: "a", textEn: "$10\\text{ m}$", textTe: "$10\\text{ మీ}$" },
      { id: "b", textEn: "$20\\text{ m}$", textTe: "$20\\text{ మీ}$" },
      { id: "c", textEn: "$40\\text{ m}$", textTe: "$40\\text{ మీ}$" },
      { id: "d", textEn: "$25\\text{ m}$", textTe: "$25\\text{ మీ}$" },
    ],
    correctOptionId: "b",
    explanationEn:
      "Using $v^2 = u^2 - 2gh$ with $v = 0$, $h = \\frac{20^2}{2 \\times 10} = 20\\text{ m}$.",
    explanationTe:
      "$v = 0$ వద్ద $h = \\frac{u^2}{2g} = \\frac{400}{20} = 20\\text{ మీ}$.",
  },
  {
    externalId: "sample-q-chemistry-001",
    examTags: ["AP", "TG", "BOTH"] as const,
    subject: Subject.CHEMISTRY,
    chapterId: "atomic-structure",
    chapterEn: "Atomic Structure",
    chapterTe: "పరమాణు నిర్మాణం",
    difficulty: "Easy",
    stemEn: "How many radial nodes are present in a $3p$ orbital?",
    stemTe: "$3p$ ఆర్బిటాల్‌లో ఎన్ని రేడియల్ నోడ్‌లు ఉంటాయి?",
    optionsJson: [
      { id: "a", textEn: "$0$", textTe: "$0$" },
      { id: "b", textEn: "$1$", textTe: "$1$" },
      { id: "c", textEn: "$2$", textTe: "$2$" },
      { id: "d", textEn: "$3$", textTe: "$3$" },
    ],
    correctOptionId: "b",
    explanationEn:
      "Radial nodes $= n - l - 1 = 3 - 1 - 1 = 1$.",
    explanationTe:
      "రేడియల్ నోడ్‌లు $= n - l - 1 = 3 - 1 - 1 = 1$.",
  },
];

async function seedBankQuestions() {
  if (process.env.NODE_ENV === "production") return;
  for (const q of SAMPLE_BANK_QUESTIONS) {
    const upserted = await prisma.question.upsert({
      where: { externalId: q.externalId },
      update: {
        examTags: [...q.examTags],
        subject: q.subject,
        chapterId: q.chapterId,
        chapterEn: q.chapterEn,
        chapterTe: q.chapterTe,
        difficulty: q.difficulty,
        stemEn: q.stemEn,
        stemTe: q.stemTe,
        optionsJson: q.optionsJson,
        sourceTitle: "Margam Internal Sample Fixture (Stage 3)",
        sourceUrl: "https://margam.local/fixtures/sample-bank",
        rightsBasis: "Original internal sample fixture",
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
      create: {
        externalId: q.externalId,
        version: 1,
        examTags: [...q.examTags],
        subject: q.subject,
        chapterId: q.chapterId,
        chapterEn: q.chapterEn,
        chapterTe: q.chapterTe,
        difficulty: q.difficulty,
        stemEn: q.stemEn,
        stemTe: q.stemTe,
        optionsJson: q.optionsJson,
        sourceTitle: "Margam Internal Sample Fixture (Stage 3)",
        sourceUrl: "https://margam.local/fixtures/sample-bank",
        rightsBasis: "Original internal sample fixture",
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
    });

    await prisma.questionKey.upsert({
      where: { questionId: upserted.id },
      update: {
        correctOptionId: q.correctOptionId,
        explanationEn: q.explanationEn,
        explanationTe: q.explanationTe,
      },
      create: {
        questionId: upserted.id,
        correctOptionId: q.correctOptionId,
        explanationEn: q.explanationEn,
        explanationTe: q.explanationTe,
      },
    });
  }
  console.log(`Seeded ${SAMPLE_BANK_QUESTIONS.length} SAMPLE bank questions.`);
}

const SAMPLE_TESTS = [
  {
    externalId: "sample-test-ap-full-mock-2027",
    titleEn: "AP EAPCET Full Mock (160Q Official Pattern)",
    titleTe: "AP EAPCET పూర్తి మాక్ పరీక్ష (160 ప్రశ్నలు)",
    mode: TestMode.FULL_MOCK,
    examTarget: ExamTarget.AP,
    year: 2027,
    subject: null,
    chapterId: null,
    difficulty: "Mixed",
    durationMinutes: 180,
    totalQuestions: 160,
    marksPerCorrect: 1,
    negativeMarks: 0,
    isExamPattern: true,
    blueprintJson: {
      MATHS: 80,
      PHYSICS: 40,
      CHEMISTRY: 40,
    },
  },
  {
    externalId: "sample-test-mpc-mini-sprint",
    titleEn: "MPC Mixed Sprint (3 Sample Questions)",
    titleTe: "MPC మిశ్రమ అభ్యాస పరీక్ష (3 నమూనా ప్రశ్నలు)",
    mode: TestMode.CUSTOM_PRACTICE,
    examTarget: ExamTarget.BOTH,
    year: 2027,
    subject: null,
    chapterId: null,
    difficulty: "Easy-Moderate",
    durationMinutes: 10,
    totalQuestions: 3,
    marksPerCorrect: 1,
    negativeMarks: 0,
    isExamPattern: false,
    blueprintJson: {
      MATHS: 1,
      PHYSICS: 1,
      CHEMISTRY: 1,
    },
  },
  {
    externalId: "sample-test-maths-matrices",
    titleEn: "Maths • Matrices Chapter Drill",
    titleTe: "గణితం • మాత్రికలు అధ్యాయ అభ్యాసం",
    mode: TestMode.CHAPTER_PRACTICE,
    examTarget: ExamTarget.BOTH,
    year: 2027,
    subject: Subject.MATHS,
    chapterId: "matrices",
    difficulty: "Moderate",
    durationMinutes: 5,
    totalQuestions: 1,
    marksPerCorrect: 4,
    negativeMarks: 1,
    isExamPattern: false,
    blueprintJson: {
      MATHS: 1,
    },
  },
];

async function seedTestDefinitions() {
  if (process.env.NODE_ENV === "production") return;
  for (const t of SAMPLE_TESTS) {
    await prisma.testDefinition.upsert({
      where: { externalId: t.externalId },
      update: {
        titleEn: t.titleEn,
        titleTe: t.titleTe,
        mode: t.mode,
        examTarget: t.examTarget,
        year: t.year,
        subject: t.subject,
        chapterId: t.chapterId,
        difficulty: t.difficulty,
        durationMinutes: t.durationMinutes,
        totalQuestions: t.totalQuestions,
        marksPerCorrect: t.marksPerCorrect,
        negativeMarks: t.negativeMarks,
        isExamPattern: t.isExamPattern,
        blueprintJson: t.blueprintJson,
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
      create: {
        externalId: t.externalId,
        titleEn: t.titleEn,
        titleTe: t.titleTe,
        mode: t.mode,
        examTarget: t.examTarget,
        year: t.year,
        subject: t.subject,
        chapterId: t.chapterId,
        difficulty: t.difficulty,
        durationMinutes: t.durationMinutes,
        totalQuestions: t.totalQuestions,
        marksPerCorrect: t.marksPerCorrect,
        negativeMarks: t.negativeMarks,
        isExamPattern: t.isExamPattern,
        blueprintJson: t.blueprintJson,
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
    });
  }
  console.log(`Seeded ${SAMPLE_TESTS.length} SAMPLE test definitions.`);
}
