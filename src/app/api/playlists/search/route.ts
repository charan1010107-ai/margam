import { NextResponse } from "next/server";
import { askAiTutor } from "@/lib/ai-tutor";
import { getVerifiedSession } from "@/lib/security";

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseIsoDurationSeconds(iso?: string): number | null {
  if (!iso) return null;
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return null;
  const hours = Number(m[1] ?? 0);
  const mins = Number(m[2] ?? 0);
  const secs = Number(m[3] ?? 0);
  return hours * 3600 + mins * 60 + secs;
}

function parseIsoDurationMinutes(iso?: string): number | null {
  const totalSec = parseIsoDurationSeconds(iso);
  if (totalSec === null) return null;
  return Math.max(1, Math.round(totalSec / 60));
}

const STUDY_KEYWORDS = [
  "eapcet",
  "eamcet",
  "jee",
  "maths",
  "math",
  "mathematics",
  "physics",
  "chemistry",
  "calculus",
  "algebra",
  "geometry",
  "trigonometry",
  "matrices",
  "determinant",
  "vector",
  "probability",
  "integration",
  "differentiation",
  "derivative",
  "integral",
  "function",
  "quadratic",
  "conic",
  "parabola",
  "ellipse",
  "hyperbola",
  "circle",
  "straight line",
  "kinematics",
  "motion",
  "thermodynamics",
  "electrostatics",
  "capacitance",
  "current",
  "electricity",
  "magnetism",
  "optics",
  "semiconductor",
  "atom",
  "nuclei",
  "gravitation",
  "oscillation",
  "wave",
  "organic",
  "inorganic",
  "hydrocarbon",
  "chemical",
  "bonding",
  "equilibrium",
  "kinetics",
  "electrochemistry",
  "stoichiometry",
  "solution",
  "polymer",
  "biomolecule",
  "haloalkane",
  "aldehyde",
  "ketone",
  "carboxylic",
  "alcohol",
  "phenol",
  "amine",
  "p-block",
  "s-block",
  "d-block",
  "coordination",
  "metallurgy",
  "one shot",
  "pyq",
  "mpc",
  "class 11",
  "class 12",
  "inter",
  "syllabus",
  "rank",
  "counselling",
  "formula",
  "formulas",
  "trick",
  "tricks",
  "shortcut",
  "shortcuts",
  "cheat sheet",
  "revision",
  "tips",
];

const BLOCKED_SPAM_KEYWORDS = [
  "#movierecap",
  "#kdrama",
  "#fyp",
  "#comedy",
  "#trending",
  "#viral",
  "trailer",
  "song",
  "vlog",
  "gaming",
  "episode",
  "prank",
  "tiktok",
];

async function isStudyQuery(q: string): Promise<boolean> {
  const lower = q.toLowerCase();
  if (STUDY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return true;
  }

  const ai = await askAiTutor({
    systemPrompt:
      "You are a strict classifier for an Indian TS/AP EAPCET Engineering exam prep platform (Maths, Physics, Chemistry, Class 11/12 MPC, EAPCET exam strategy). Reply ONLY with YES if the query is a legitimate academic/study/EAPCET topic, or NO if it is entertainment, TV shows, movies, celebrities, music, gaming, or off-topic.",
    userPrompt: `Query: "${q}"`,
    maxTokens: 40,
  });

  if (ai) {
    return ai.text.trim().toUpperCase().startsWith("YES");
  }

  return false;
}

function isRelevantStudyVideo(title: string, description: string): boolean {
  const combined = `${title} ${description}`.toLowerCase();
  if (BLOCKED_SPAM_KEYWORDS.some((bad) => combined.includes(bad))) {
    return false;
  }
  return STUDY_KEYWORDS.some((kw) => combined.includes(kw));
}

export async function GET(request: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "YouTube search is not configured yet.", results: [] },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const formatParam = url.searchParams.get("format")?.toUpperCase();
  if (q.length < 2 || q.length > 100) {
    return NextResponse.json(
      { error: "Query must be between 2 and 100 characters.", results: [] },
      { status: 400 }
    );
  }

  const allowed = await isStudyQuery(q);
  if (!allowed) {
    return NextResponse.json(
      {
        error:
          "Only EAPCET Maths, Physics, Chemistry, and exam-prep topics are allowed in distraction-free mode.",
        results: [],
      },
      { status: 400 }
    );
  }

  try {
    let query =
      q.toLowerCase().includes("eapcet") || q.toLowerCase().includes("eamcet")
        ? q
        : `${q} EAPCET`;
    if (formatParam === "SHORT" && !query.toLowerCase().includes("short")) {
      query = `${query} shorts`;
    }
    const durationParam = formatParam === "SHORT" ? "&videoDuration=short" : "";
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=27${durationParam}&maxResults=10&q=${encodeURIComponent(
      query
    )}&key=${encodeURIComponent(apiKey)}`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) {
      return NextResponse.json(
        { error: "YouTube API request failed.", results: [] },
        { status: 502 }
      );
    }
    const searchJson = (await searchRes.json()) as {
      items?: Array<{ id?: { videoId?: string } }>;
    };
    const ids = (searchJson.items ?? [])
      .map((i) => i.id?.videoId)
      .filter((id): id is string => Boolean(id));

    if (ids.length === 0) {
      return NextResponse.json({ results: [] });
    }

    const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${ids.join(
      ","
    )}&key=${encodeURIComponent(apiKey)}`;
    const detailsRes = await fetch(detailsUrl);
    if (!detailsRes.ok) {
      return NextResponse.json({ results: [] });
    }
    const detailsJson = (await detailsRes.json()) as {
      items?: Array<{
        id: string;
        snippet: { title: string; description?: string; channelTitle: string };
        contentDetails?: { duration?: string };
        status?: { embeddable?: boolean; privacyStatus?: string };
      }>;
    };

    const results = (detailsJson.items ?? [])
      .filter(
        (v) =>
          v.status?.embeddable !== false &&
          v.status?.privacyStatus === "public" &&
          isRelevantStudyVideo(v.snippet.title, v.snippet.description ?? "")
      )
      .slice(0, 8)
      .map((v) => {
        const durationSeconds = parseIsoDurationSeconds(
          v.contentDetails?.duration
        );
        const title = decodeHtml(v.snippet.title);
        const isShort =
          (durationSeconds !== null && durationSeconds <= 180) ||
          /#?shorts?\b/i.test(title);
        return {
          youtubeId: v.id,
          youtubeUrl: `https://www.youtube.com/watch?v=${v.id}`,
          title,
          creator: decodeHtml(v.snippet.channelTitle),
          durationMinutes: parseIsoDurationMinutes(v.contentDetails?.duration),
          durationSeconds,
          format: isShort ? ("SHORT" as const) : ("FULL" as const),
        };
      });

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Unable to search YouTube right now.", results: [] },
      { status: 500 }
    );
  }
}
