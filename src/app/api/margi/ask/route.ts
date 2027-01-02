import { NextResponse } from "next/server";
import { z } from "zod";
import { getRuntimeDb, withStudentContext } from "@/lib/db";
import { isSampleAllowed } from "@/lib/env";
import {
  checkDistributedRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import {
  BoundedTtlCache,
  getRedisJson,
  setRedisJson,
} from "@/lib/response-cache";
import { getVerifiedSession } from "@/lib/security";

import { askAiTutor, type AiTutorResult } from "@/lib/ai-tutor";

const aiExplanationCache = new BoundedTtlCache<AiTutorResult>(500, 15 * 60_000);

const askSchema = z.object({
  question: z.string().trim().min(1).max(600),
  locale: z.enum(["en", "te"]).default("en"),
  questionId: z.string().trim().min(1).optional(),
  selectedOptionId: z.string().trim().min(1).optional(),
});

type Intent =
  | "study_next"
  | "streak"
  | "why_wrong"
  | "due_cards"
  | "exam_date"
  | "workshops"
  | "unknown";

function matchIntent(q: string): Intent {
  const lower = q.toLowerCase();
  if (lower.includes("study next") || lower.includes("ఏమి చదవాలి")) return "study_next";
  if (lower.includes("streak") || lower.includes("స్ట్రీక్")) return "streak";
  if (lower.includes("wrong") || lower.includes("తప్పు")) return "why_wrong";
  if (lower.includes("due") || lower.includes("కార్డులు")) return "due_cards";
  if (lower.includes("exam") || lower.includes("పరీక్ష ఎప్పుడు")) return "exam_date";
  if (lower.includes("workshop") || lower.includes("వర్క్‌షాప్")) return "workshops";
  return "unknown";
}

export async function POST(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`margi-ask:${session.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid question." }, { status: 400 });
  }

  const { question, locale, questionId, selectedOptionId } = parsed.data;
  const intent = matchIntent(question);
  const needsQuestionContext = Boolean(
    questionId && (intent === "why_wrong" || intent === "unknown")
  );

  const { profile, qContext } = await withStudentContext(
    session.userId,
    async (tx) => {
      const studentProfile = await tx.studentProfile.findUnique({
        where: { userId: session.userId },
      });

      if (!needsQuestionContext || !questionId) {
        return { profile: studentProfile, qContext: null };
      }

      const q = await tx.question.findUnique({
        where: { id: questionId },
        include: { answerKey: true },
      });
      if (!q) {
        return { profile: studentProfile, qContext: null };
      }

      const dailySub = await tx.dailySubmission.findFirst({
        where: {
          userId: session.userId,
          assignment: { questionId: q.id },
        },
        select: { selectedOptionId: true, isCorrect: true },
        orderBy: { submittedAt: "desc" },
      });
      return { profile: studentProfile, qContext: { q, dailySub } };
    }
  );

  const namePrefix = profile?.nickname ? `${profile.nickname}, ` : "";

  // AI-powered detailed question breakdown when a questionId is in context
  if (qContext) {
    {
      const { q, dailySub } = qContext;
      const opts = Array.isArray(q.optionsJson)
        ? (q.optionsJson as Array<{ id: string; textEn: string; textTe: string }>)
        : [];
      const optsText = opts
        .map((o, idx) => `${String.fromCharCode(65 + idx)}. ${o.textEn}`)
        .join("\n");
      const hasSubmitted = Boolean(dailySub);
      const chosenId = dailySub?.selectedOptionId ?? selectedOptionId ?? null;
      const chosenIdx = chosenId ? opts.findIndex((o) => o.id === chosenId) : -1;
      const chosenLabel =
        chosenIdx >= 0 ? `${String.fromCharCode(65 + chosenIdx)} (${opts[chosenIdx]?.textEn})` : "None";

      const correctId = q.answerKey?.correctOptionId ?? null;
      const correctIdx = correctId ? opts.findIndex((o) => o.id === correctId) : -1;
      const correctLabel =
        correctIdx >= 0 ? `${String.fromCharCode(65 + correctIdx)} (${opts[correctIdx]?.textEn})` : "";

      const systemPrompt =
        locale === "te"
          ? "You are Margie, a warm, sharp TS/AP EAPCET study cat & tutor. Explain clearly in simple Telugu with English technical terms. Always use $...$ for inline math and $$...$$ for display math (never \\( or \\[). Keep answers concise, structured, and exam-focused."
          : "You are Margie, a warm, sharp TS/AP EAPCET tutor for Engineering (Maths, Physics, Chemistry). Be concise, crystal-clear, and structured (1. Core formula/concept, 2. Quick steps, 3. EAPCET exam tip). Always use $...$ for inline math and $$...$$ for display math (never \\( or \\[).";

      const userPrompt = hasSubmitted
        ? [
            `Student asks: "${question}"`,
            `Subject: ${q.subject} | Chapter: ${q.chapterEn} | Source: ${q.sourceTitle}`,
            `Question: ${q.stemEn}`,
            `Options:\n${optsText}`,
            `Student chose: ${chosenLabel} (${dailySub?.isCorrect ? "Correct" : "Incorrect"})`,
            `Official Correct Answer: ${correctLabel}`,
            `Official Solution Note: ${q.answerKey?.explanationEn ?? ""}`,
            `Provide: 1) Core Concept & Formula, 2) Step-by-step solution, 3) Why the student's pick (if wrong) or common trap fails, and 4) Quick EAPCET exam tip.`,
          ].join("\n\n")
        : [
            `Student asks (before submitting): "${question}"`,
            `Subject: ${q.subject} | Chapter: ${q.chapterEn} | Source: ${q.sourceTitle}`,
            `Question: ${q.stemEn}`,
            `Options:\n${optsText}`,
            `IMPORTANT: Do NOT reveal which option (A/B/C/D) is correct yet! Give only the relevant formula/concept and a helpful hint to solve it.`,
          ].join("\n\n");

      const cacheKey = [
        q.id,
        hasSubmitted ? "submitted" : "hint",
        chosenId ?? "none",
        locale,
        question.toLowerCase(),
      ].join("|");

      let ai = aiExplanationCache.get(cacheKey);
      const redisCacheKey = `margam:ai:v1:${cacheKey}`;
      if (!ai) {
        ai = await getRedisJson<AiTutorResult>(redisCacheKey);
        if (ai) {
          aiExplanationCache.set(cacheKey, ai);
        }
      }
      if (!ai) {
        ai = await askAiTutor({ systemPrompt, userPrompt, maxTokens: 900 });
        if (ai) {
          aiExplanationCache.set(cacheKey, ai);
          void setRedisJson(redisCacheKey, ai, 3600);
        }
      }
      if (ai) {
        return NextResponse.json({
          intent,
          reply: ai.text,
          provider: ai.provider,
          actionLabel: locale === "te" ? "చాప్టర్ ప్రాక్టీస్ చేయండి" : "Practice this chapter",
          actionHref: "/tests",
          citation: {
            sourceTitle: q.sourceTitle,
            officialNoticePage: q.sourceUrl,
            verifiedAt: q.verifiedAt.toISOString().slice(0, 10),
          },
        });
      }
    }
  }

  if (intent === "study_next") {
    const firstSub = profile?.dailySubjects?.[0] ?? "MATHS";
    const reply =
      locale === "te"
        ? `${namePrefix}మీ రోజువారీ సబ్జెక్టులలో మొదటిది ${firstSub}. డ్యాష్‌బోర్డ్‌లో ఈ రోజు ప్రశ్నతో ప్రారంభించండి.`
        : `${namePrefix}start with ${firstSub} from your daily subjects on the Dashboard.`;
    return NextResponse.json({
      intent,
      reply,
      actionLabel: locale === "te" ? "డ్యాష్‌బోర్డ్ తెరవండి" : "Open Dashboard",
      actionHref: "/dashboard",
      citation: null,
    });
  }

  if (intent === "streak") {
    const reply =
      locale === "te"
        ? "ప్రస్తుతం మీ రోజువారీ స్ట్రీక్ డేటా స్టేజ్ 3 లో డ్యాష్‌బోర్డ్ నుండి లెక్కించబడుతుంది. ప్రతి పూర్తయిన రోజువారీ ప్రశ్న లేదా పరీక్ష ఒక రోజుగా లెక్కించబడుతుంది."
        : "Daily streak tracking activates with daily practice in Stage 3. Any submitted daily answer, completed test, or rated review counts as one day.";
    return NextResponse.json({
      intent,
      reply,
      actionLabel: locale === "te" ? "డ్యాష్‌బోర్డ్ చూడండి" : "Go to Dashboard",
      actionHref: "/dashboard",
      citation: null,
    });
  }

  if (intent === "why_wrong") {
    const reply =
      locale === "te"
        ? "ప్రశ్నను సమర్పించిన తర్వాత మాత్రమే సమీక్షించిన దశలవారీ వివరణ చూపబడుతుంది. మీ గత తప్పులను చూడటానికి ఫ్లాష్‌కార్డులు లేదా పరీక్షా ఫలితాలను తెరవండి."
        : "Reviewed step-by-step explanations appear right after you submit an answer. Open your recent test results or flashcards to review mistakes.";
    return NextResponse.json({
      intent,
      reply,
      actionLabel: locale === "te" ? "పరీక్షలు చూడండి" : "Open Tests",
      actionHref: "/tests",
      citation: null,
    });
  }

  if (intent === "due_cards") {
    const reply =
      locale === "te"
        ? "ప్రస్తుతం బాకీ ఉన్న ఫ్లాష్‌కార్డులు ఏవీ లేవు లేదా రివిజన్ విభాగం స్టేజ్ 5 లో తెరుచుకుంటుంది."
        : "No due flashcards are recorded yet (spaced repetition decks open in Stage 5).";
    return NextResponse.json({
      intent,
      reply,
      actionLabel: locale === "te" ? "ఫ్లాష్‌కార్డులు" : "Open Flashcards",
      actionHref: "/flashcards",
      citation: null,
    });
  }

  if (intent === "exam_date") {
    const db = getRuntimeDb();
    const allowSamples = isSampleAllowed();
    const target = profile?.examTarget ?? "AP";
    const fact = await db.examFact.findFirst({
      where: {
        status: "PUBLISHED",
        factType: "EXAM_DATE",
        ...(target === "BOTH" ? {} : { examCode: target }),
        ...(allowSamples ? {} : { isSample: false }),
      },
      orderBy: { verifiedAt: "desc" },
    });

    if (!fact) {
      const reply =
        locale === "te"
          ? `${target} EAPCET అధికారిక పరీక్ష తేదీ ఇంకా ధృవీకరించబడలేదు. అధికారిక APSCHE / TGCHE ప్రకటనలు ప్రచురించబడిన తర్వాత ఇక్కడ చూపబడతాయి.`
          : `An official ${target} EAPCET exam date has not been verified in Margam yet. Confirmed dates are published only with official APSCHE / TGCHE notice links.`;
      return NextResponse.json({
        intent,
        reply,
        actionLabel: locale === "te" ? "పరీక్షలు చూడండి" : "View Tests",
        actionHref: "/tests",
        citation: null,
      });
    }

    return NextResponse.json({
      intent,
      reply: locale === "te" ? fact.valueTe : fact.valueEn,
      actionLabel: locale === "te" ? "పరీక్షలు చూడండి" : "View Tests",
      actionHref: "/tests",
      citation: {
        sourceTitle: fact.sourceTitle,
        officialNoticePage: fact.officialNoticePage,
        verifiedAt: fact.verifiedAt.toISOString().slice(0, 10),
      },
    });
  }

  if (intent === "workshops") {
    const interests = profile?.interests?.length
      ? profile.interests.join(", ")
      : null;
    const reply =
      locale === "te"
        ? interests
          ? `${namePrefix}మీ ఆసక్తుల (${interests}) ఆధారంగా వర్క్‌షాప్‌ల కోసం అన్వేషణ విభాగాన్ని చూడండి.`
          : "మీ ఆసక్తులను సెట్టింగులలో ఎంచుకోండి లేదా రాబోయే ఈవెంట్లను అన్వేషణలో చూడండి."
        : interests
          ? `${namePrefix}browse Events & Workshops matched to your interests (${interests}).`
          : "Browse upcoming Events & Workshops, or add interests in Settings for tailored matches.";
    return NextResponse.json({
      intent,
      reply,
      actionLabel: locale === "te" ? "అన్వేషణ తెరవండి" : "Explore Events",
      actionHref: "/explore",
      citation: null,
    });
  }

  if (intent === "unknown") {
    const ai = await askAiTutor({
      systemPrompt:
        locale === "te"
          ? "You are Margie, a warm, sharp TS/AP EAPCET study cat & tutor. Answer clearly and concisely in Telugu with English technical terms. Use $...$ for inline math and $$...$$ for display math (never \\( or \\[). Include a quick EAPCET tip or trap when relevant."
          : "You are Margie, a warm, sharp TS/AP EAPCET tutor (Maths, Physics, Chemistry). Give accurate, concise, exam-ready explanations: state the core formula/answer clearly, explain key variables briefly, and add one EAPCET shortcut or common trap. Always use $...$ for inline math and $$...$$ for display math (never \\( or \\[).",
      userPrompt: question,
      maxTokens: 700,
    });
    if (ai) {
      return NextResponse.json({
        intent: "ai_tutor",
        reply: ai.text,
        provider: ai.provider,
        actionLabel: null,
        actionHref: null,
        citation: null,
      });
    }
  }

  return NextResponse.json({
    intent: "unknown",
    reply:
      locale === "te"
        ? "దయచేసి దిగువన ఉన్న త్వరిత ప్రశ్నలలో ఒకదాన్ని ఎంచుకోండి: ఏమి చదవాలి, స్ట్రీక్, పరీక్ష తేదీ, లేదా వర్క్‌షాప్‌లు."
        : "Try one of the quick questions below: study next, streak, why wrong, due cards, exam date, or workshops.",
    actionLabel: null,
    actionHref: null,
    citation: null,
  });
}
