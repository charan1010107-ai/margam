import { PrismaClient, Subject, PublicationStatus, TestMode, ExamTarget } from "@prisma/client";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional in CI
}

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
  await seedStage5Fixtures();
  await seedStage6Fixtures();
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

const SAMPLE_DECKS = [
  {
    externalId: "sample-deck-physics-units",
    subject: Subject.PHYSICS,
    chapterId: "units-dimensions",
    chapterEn: "Units & Dimensions",
    chapterTe: "కొలతలు & మితులు",
    titleEn: "Core Constants & Dimensions",
    titleTe: "ముఖ్యమైన స్థిరాంకాలు & మితులు",
    descriptionEn: "Essential dimensional formulas frequently tested in EAPCET.",
    descriptionTe: "EAPCET లో తరచుగా అడిగే ముఖ్యమైన మితి సూత్రాలు.",
    cards: [
      {
        externalId: "sample-card-planck",
        frontEn: "What is the dimensional formula of Planck's constant $h$?",
        frontTe: "ప్లాంక్ స్థిరాంకం $h$ యొక్క మితి సూత్రం ఏమిటి?",
        backEn: "$[M L^2 T^{-1}]$",
        backTe: "$[M L^2 T^{-1}]$",
        explanationEn: "From $E = h\\nu$, $[h] = \\frac{[E]}{[\\nu]} = \\frac{M L^2 T^{-2}}{T^{-1}} = M L^2 T^{-1}$.",
        explanationTe: "$E = h\\nu$ నుండి $[h] = \\frac{M L^2 T^{-2}}{T^{-1}} = M L^2 T^{-1}$.",
      },
      {
        externalId: "sample-card-gravitational",
        frontEn: "What is the dimensional formula of the universal gravitational constant $G$?",
        frontTe: "విశ్వ గురుత్వాకర్షణ స్థిరాంకం $G$ యొక్క మితి సూత్రం ఏమిటి?",
        backEn: "$[M^{-1} L^3 T^{-2}]$",
        backTe: "$[M^{-1} L^3 T^{-2}]$",
        explanationEn: "From $F = \\frac{G m_1 m_2}{r^2}$, $[G] = \\frac{M L T^{-2} \\cdot L^2}{M^2} = M^{-1} L^3 T^{-2}$.",
        explanationTe: "$F = \\frac{G m_1 m_2}{r^2}$ నుండి $[G] = M^{-1} L^3 T^{-2}$.",
      },
    ],
  },
  {
    externalId: "sample-deck-maths-matrices",
    subject: Subject.MATHS,
    chapterId: "matrices",
    chapterEn: "Matrices & Determinants",
    chapterTe: "మాత్రికలు & నిర్ధారకాలు",
    titleEn: "Determinant Properties",
    titleTe: "నిర్ధారకాల ధర్మాలు",
    descriptionEn: "Quick properties for $2\\times 2$ and $3\\times 3$ matrices.",
    descriptionTe: "$2\\times 2$ మరియు $3\\times 3$ మాత్రికల ముఖ్య ధర్మాలు.",
    cards: [
      {
        externalId: "sample-card-det-ka",
        frontEn: "For an $n \\times n$ matrix $A$ and scalar $k$, what is $\\det(kA)$?",
        frontTe: "$n \\times n$ మాత్రిక $A$ మరియు స్థిరాంకం $k$ కు $\\det(kA)$ ఎంత?",
        backEn: "$k^n \\det(A)$",
        backTe: "$k^n \\det(A)$",
        explanationEn: "Each of the $n$ rows gets multiplied by $k$, pulling out $k^n$.",
        explanationTe: "ప్రతి అడ్డు వరుస $k$ తో గుణించబడుతుంది కాబట్టి $k^n$ బయటకు వస్తుంది.",
      },
    ],
  },
];

const SAMPLE_PLAYLISTS = [
  {
    externalId: "sample-pl-kinematics",
    subject: Subject.PHYSICS,
    chapterId: "kinematics",
    chapterEn: "Kinematics",
    chapterTe: "గతిశాస్త్రం",
    titleEn: "Kinematics Graphs & Equations (Sample Lesson)",
    titleTe: "గతిశాస్త్రం గ్రాఫ్‌లు & సమీకరణాలు (నమూనా పాఠం)",
    creator: "Margam Sample Educator",
    medium: "en",
    youtubeId: "dQw4w9WgXcQ",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    durationMinutes: 18,
  },
  {
    externalId: "sample-pl-matrices-te",
    subject: Subject.MATHS,
    chapterId: "matrices",
    chapterEn: "Matrices & Determinants",
    chapterTe: "మాత్రికలు & నిర్ధారకాలు",
    titleEn: "Matrices Core Concepts (Telugu Medium Sample)",
    titleTe: "మాత్రికలు ప్రాథమిక అంశాలు (తెలుగు మాధ్యమం నమూనా)",
    creator: "Margam Telugu Sample",
    medium: "te",
    youtubeId: "ysz5S6PUM-U",
    youtubeUrl: "https://www.youtube.com/watch?v=ysz5S6PUM-U",
    durationMinutes: 24,
  },
];

async function seedStage5Fixtures() {
  if (process.env.NODE_ENV === "production") return;

  for (const d of SAMPLE_DECKS) {
    const deck = await prisma.flashcardDeck.upsert({
      where: { externalId: d.externalId },
      update: {
        subject: d.subject,
        chapterId: d.chapterId,
        chapterEn: d.chapterEn,
        chapterTe: d.chapterTe,
        titleEn: d.titleEn,
        titleTe: d.titleTe,
        descriptionEn: d.descriptionEn,
        descriptionTe: d.descriptionTe,
        sourceTitle: "Margam Internal Sample Fixture (Stage 5)",
        sourceUrl: "https://margam.local/fixtures/sample-decks",
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
      create: {
        externalId: d.externalId,
        subject: d.subject,
        chapterId: d.chapterId,
        chapterEn: d.chapterEn,
        chapterTe: d.chapterTe,
        titleEn: d.titleEn,
        titleTe: d.titleTe,
        descriptionEn: d.descriptionEn,
        descriptionTe: d.descriptionTe,
        sourceTitle: "Margam Internal Sample Fixture (Stage 5)",
        sourceUrl: "https://margam.local/fixtures/sample-decks",
        verifiedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
    });

    for (const c of d.cards) {
      await prisma.flashcard.upsert({
        where: { externalId: c.externalId },
        update: {
          deckId: deck.id,
          frontEn: c.frontEn,
          frontTe: c.frontTe,
          backEn: c.backEn,
          backTe: c.backTe,
          explanationEn: c.explanationEn,
          explanationTe: c.explanationTe,
          status: PublicationStatus.PUBLISHED,
          isSample: true,
        },
        create: {
          externalId: c.externalId,
          deckId: deck.id,
          frontEn: c.frontEn,
          frontTe: c.frontTe,
          backEn: c.backEn,
          backTe: c.backTe,
          explanationEn: c.explanationEn,
          explanationTe: c.explanationTe,
          status: PublicationStatus.PUBLISHED,
          isSample: true,
        },
      });
    }
  }

  for (const p of SAMPLE_PLAYLISTS) {
    await prisma.playlist.upsert({
      where: { externalId: p.externalId },
      update: {
        subject: p.subject,
        chapterId: p.chapterId,
        chapterEn: p.chapterEn,
        chapterTe: p.chapterTe,
        titleEn: p.titleEn,
        titleTe: p.titleTe,
        creator: p.creator,
        medium: p.medium,
        youtubeId: p.youtubeId,
        youtubeUrl: p.youtubeUrl,
        durationMinutes: p.durationMinutes,
        sourceTitle: "Margam Internal Sample Fixture (Stage 5)",
        sourceUrl: "https://margam.local/fixtures/sample-playlists",
        embedCheckedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
      create: {
        externalId: p.externalId,
        subject: p.subject,
        chapterId: p.chapterId,
        chapterEn: p.chapterEn,
        chapterTe: p.chapterTe,
        titleEn: p.titleEn,
        titleTe: p.titleTe,
        creator: p.creator,
        medium: p.medium,
        youtubeId: p.youtubeId,
        youtubeUrl: p.youtubeUrl,
        durationMinutes: p.durationMinutes,
        sourceTitle: "Margam Internal Sample Fixture (Stage 5)",
        sourceUrl: "https://margam.local/fixtures/sample-playlists",
        embedCheckedAt: new Date("2026-12-10T00:00:00Z"),
        status: PublicationStatus.PUBLISHED,
        isSample: true,
      },
    });
  }

  console.log(
    `Seeded ${SAMPLE_DECKS.length} SAMPLE decks and ${SAMPLE_PLAYLISTS.length} SAMPLE playlists.`
  );
}

async function seedStage6Fixtures() {
  if (process.env.NODE_ENV === "production") return;

  await prisma.scholarship.upsert({
    where: { externalId: "sample-sch-ap-epass" },
    update: {
      titleEn: "AP Jnanabhumi Post-Matric Scholarship (Sample)",
      titleTe: "AP జ్ఞానభూమి పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్ (నమూనా)",
      sponsor: "Government of Andhra Pradesh (Sample Notice)",
      states: ["AP"],
      level: "Engineering / Intermediate",
      awardTerms: "Tuition & maintenance allowance per official slab",
      eligibility: "Check eligibility on official Jnanabhumi portal (income & domicile rules apply).",
      documents: ["Aadhaar", "Income Certificate", "Bonafide Certificate"],
      deadlineKind: "ROLLING",
      closesAt: null,
      applicationUrl: "https://jnanabhumi.ap.gov.in/",
      sourceTitle: "Margam Internal Sample Fixture (Stage 6)",
      sourceUrl: "https://jnanabhumi.ap.gov.in/",
      rightsBasis: "Public official portal reference (sample fixture)",
      verifiedAt: new Date("2026-12-10T00:00:00Z"),
      status: PublicationStatus.PUBLISHED,
      isSample: true,
    },
    create: {
      externalId: "sample-sch-ap-epass",
      titleEn: "AP Jnanabhumi Post-Matric Scholarship (Sample)",
      titleTe: "AP జ్ఞానభూమి పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్ (నమూనా)",
      sponsor: "Government of Andhra Pradesh (Sample Notice)",
      states: ["AP"],
      level: "Engineering / Intermediate",
      awardTerms: "Tuition & maintenance allowance per official slab",
      eligibility: "Check eligibility on official Jnanabhumi portal (income & domicile rules apply).",
      documents: ["Aadhaar", "Income Certificate", "Bonafide Certificate"],
      deadlineKind: "ROLLING",
      closesAt: null,
      applicationUrl: "https://jnanabhumi.ap.gov.in/",
      sourceTitle: "Margam Internal Sample Fixture (Stage 6)",
      sourceUrl: "https://jnanabhumi.ap.gov.in/",
      rightsBasis: "Public official portal reference (sample fixture)",
      verifiedAt: new Date("2026-12-10T00:00:00Z"),
      status: PublicationStatus.PUBLISHED,
      isSample: true,
    },
  });

  await prisma.eventListing.upsert({
    where: { externalId: "sample-evt-robotics-online" },
    update: {
      titleEn: "Weekend Robotics & Embedded Systems Intro (Sample)",
      titleTe: "వీకెండ్ రోబోటిక్స్ & ఎంబెడెడ్ సిస్టమ్స్ వర్క్‌షాప్ (నమూనా)",
      organizer: "Margam Sample STEM Collective",
      type: "Workshop",
      tags: ["robotics", "coding"],
      ageRules: "Ages 15–20 (Intermediate & UG)",
      mode: "ONLINE",
      district: "ONLINE_ONLY",
      venue: "Online Live Session",
      startsAt: new Date("2027-01-17T10:30:00Z"),
      endsAt: new Date("2027-01-17T12:30:00Z"),
      timezone: "Asia/Kolkata",
      feeTerms: "Free",
      registerBy: new Date("2027-01-16T18:29:00Z"),
      registrationUrl: "https://margam.local/fixtures/sample-event",
      sourceTitle: "Margam Internal Sample Fixture (Stage 6)",
      sourceUrl: "https://margam.local/fixtures/sample-event",
      rightsBasis: "Original internal sample fixture",
      verifiedAt: new Date("2026-12-10T00:00:00Z"),
      status: PublicationStatus.PUBLISHED,
      isSample: true,
    },
    create: {
      externalId: "sample-evt-robotics-online",
      titleEn: "Weekend Robotics & Embedded Systems Intro (Sample)",
      titleTe: "వీకెండ్ రోబోటిక్స్ & ఎంబెడెడ్ సిస్టమ్స్ వర్క్‌షాప్ (నమూనా)",
      organizer: "Margam Sample STEM Collective",
      type: "Workshop",
      tags: ["robotics", "coding"],
      ageRules: "Ages 15–20 (Intermediate & UG)",
      mode: "ONLINE",
      district: "ONLINE_ONLY",
      venue: "Online Live Session",
      startsAt: new Date("2027-01-17T10:30:00Z"),
      endsAt: new Date("2027-01-17T12:30:00Z"),
      timezone: "Asia/Kolkata",
      feeTerms: "Free",
      registerBy: new Date("2027-01-16T18:29:00Z"),
      registrationUrl: "https://margam.local/fixtures/sample-event",
      sourceTitle: "Margam Internal Sample Fixture (Stage 6)",
      sourceUrl: "https://margam.local/fixtures/sample-event",
      rightsBasis: "Original internal sample fixture",
      verifiedAt: new Date("2026-12-10T00:00:00Z"),
      status: PublicationStatus.PUBLISHED,
      isSample: true,
    },
  });

  console.log("Seeded Stage 6 SAMPLE scholarship and event.");
}
