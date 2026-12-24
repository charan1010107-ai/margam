import fs from "node:fs";
import path from "node:path";
import { PrismaClient, type Subject } from "@prisma/client";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional when env vars are injected
}

const connectionUrl =
  process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;

const prisma = new PrismaClient(
  connectionUrl ? { datasources: { db: { url: connectionUrl } } } : undefined
);

interface TopicSpec {
  externalId: string;
  subject: Subject;
  chapterId: string;
  chapterEn: string;
  chapterTe: string;
  query: string;
  medium: "en" | "te";
}

const TOPICS: TopicSpec[] = [
  // MATHS (12 high-weightage chapters)
  { externalId: "yt-math-functions", subject: "MATHS", chapterId: "math-functions", chapterEn: "Functions", chapterTe: "ప్రమేయాలు", query: "EAPCET Maths Functions one shot", medium: "en" },
  { externalId: "yt-math-matrices", subject: "MATHS", chapterId: "math-matrices", chapterEn: "Matrices", chapterTe: "మాత్రికలు", query: "TG EAPCET Matrices Determinants one shot", medium: "te" },
  { externalId: "yt-math-complex", subject: "MATHS", chapterId: "math-complex-numbers", chapterEn: "Complex Numbers", chapterTe: "సంకీర్ణ సంఖ్యలు", query: "EAPCET Complex Numbers one shot", medium: "en" },
  { externalId: "yt-math-quadratic", subject: "MATHS", chapterId: "math-quadratic-expressions", chapterEn: "Quadratic Expressions", chapterTe: "వర్గ సమాసాలు", query: "EAPCET Quadratic Equations Expressions one shot", medium: "en" },
  { externalId: "yt-math-permutations", subject: "MATHS", chapterId: "math-permutations-combinations", chapterEn: "Permutations and Combinations", chapterTe: "ప్రస్తారాలు మరియు సంయోగాలు", query: "EAPCET Permutations and Combinations one shot", medium: "en" },
  { externalId: "yt-math-vectors", subject: "MATHS", chapterId: "math-addition-of-vectors", chapterEn: "Addition of Vectors", chapterTe: "సదిశల సంకలనం", query: "EAPCET Vectors 3D Geometry one shot", medium: "en" },
  { externalId: "yt-math-probability", subject: "MATHS", chapterId: "math-probability-bayes", chapterEn: "Probability and Bayes' Theorem", chapterTe: "సంభావ్యత మరియు బేయస్ సిద్ధాంతం", query: "EAPCET Probability one shot", medium: "en" },
  { externalId: "yt-math-straight-lines", subject: "MATHS", chapterId: "math-straight-lines", chapterEn: "Straight Lines", chapterTe: "సరళరేఖలు", query: "EAPCET Straight Lines one shot", medium: "te" },
  { externalId: "yt-math-circles", subject: "MATHS", chapterId: "math-circles", chapterEn: "Circles and System of Circles", chapterTe: "వృత్తాలు మరియు వృత్త సముదాయాలు", query: "EAPCET Circles one shot", medium: "en" },
  { externalId: "yt-math-conics", subject: "MATHS", chapterId: "math-conic-sections", chapterEn: "Parabola, Ellipse and Hyperbola", chapterTe: "పరావలయం, దీర్ఘవృత్తం మరియు అతిపరావలయం", query: "EAPCET Conic Sections Parabola Ellipse Hyperbola one shot", medium: "en" },
  { externalId: "yt-math-differentiation", subject: "MATHS", chapterId: "math-differentiation", chapterEn: "Differentiation and its Applications", chapterTe: "అవకలనం మరియు దాని అనువర్తనాలు", query: "EAPCET Differentiation Applications of Derivatives one shot", medium: "en" },
  { externalId: "yt-math-integration", subject: "MATHS", chapterId: "math-integration", chapterEn: "Integration", chapterTe: "సమాకలనం", query: "EAPCET Integration Indefinite Definite one shot", medium: "en" },

  // PHYSICS (10 high-weightage chapters)
  { externalId: "yt-phys-kinematics", subject: "PHYSICS", chapterId: "phys-motion-straight-line", chapterEn: "Motion in a Straight Line", chapterTe: "సరళరేఖా గమనం", query: "EAPCET Physics Kinematics Motion in a Straight Line one shot", medium: "en" },
  { externalId: "yt-phys-laws", subject: "PHYSICS", chapterId: "phys-laws-of-motion", chapterEn: "Laws of Motion", chapterTe: "గమన నియమాలు", query: "EAPCET Physics Laws of Motion one shot", medium: "en" },
  { externalId: "yt-phys-work-energy", subject: "PHYSICS", chapterId: "phys-work-energy-power", chapterEn: "Work, Energy and Power", chapterTe: "పని, శక్తి మరియు సామర్థ్యం", query: "EAPCET Physics Work Energy Power one shot", medium: "te" },
  { externalId: "yt-phys-rotational", subject: "PHYSICS", chapterId: "phys-rotational-motion", chapterEn: "Systems of Particles and Rotational Motion", chapterTe: "కణాల వ్యవస్థలు మరియు భ్రమణ గమనం", query: "EAPCET Physics Rotational Motion one shot", medium: "en" },
  { externalId: "yt-phys-thermodynamics", subject: "PHYSICS", chapterId: "phys-thermodynamics", chapterEn: "Thermodynamics", chapterTe: "ఉష్ణగతిక శాస్త్రం", query: "EAPCET Physics Thermodynamics one shot", medium: "en" },
  { externalId: "yt-phys-electrostatics", subject: "PHYSICS", chapterId: "phys-electric-charges", chapterEn: "Electric Charges and Fields", chapterTe: "విద్యుత్ ఆవేశాలు మరియు క్షేత్రాలు", query: "EAPCET Physics Electrostatics Electric Charges one shot", medium: "en" },
  { externalId: "yt-phys-current", subject: "PHYSICS", chapterId: "phys-current-electricity", chapterEn: "Current Electricity", chapterTe: "ప్రవాహ విద్యుత్", query: "EAPCET Physics Current Electricity one shot", medium: "te" },
  { externalId: "yt-phys-magnetism", subject: "PHYSICS", chapterId: "phys-moving-charges", chapterEn: "Moving Charges and Magnetism", chapterTe: "చలించే ఆవేశాలు మరియు అయస్కాంతత్వం", query: "EAPCET Physics Moving Charges and Magnetism one shot", medium: "en" },
  { externalId: "yt-phys-ray-optics", subject: "PHYSICS", chapterId: "phys-ray-optics", chapterEn: "Ray Optics", chapterTe: "కిరణ దృగ్విజ్ఞానం", query: "EAPCET Physics Ray Optics one shot", medium: "en" },
  { externalId: "yt-phys-semiconductors", subject: "PHYSICS", chapterId: "phys-semiconductors", chapterEn: "Semiconductor Electronics", chapterTe: "అర్ధవాహక ఎలక్ట్రానిక్స్", query: "EAPCET Physics Semiconductors one shot", medium: "en" },

  // CHEMISTRY (10 high-weightage chapters)
  { externalId: "yt-chem-atomic", subject: "CHEMISTRY", chapterId: "chem-atomic-structure", chapterEn: "Atomic Structure", chapterTe: "పరమాణు నిర్మాణం", query: "EAPCET Chemistry Atomic Structure one shot", medium: "en" },
  { externalId: "yt-chem-bonding", subject: "CHEMISTRY", chapterId: "chem-chemical-bonding", chapterEn: "Chemical Bonding", chapterTe: "రసాయన బంధం", query: "EAPCET Chemistry Chemical Bonding one shot", medium: "en" },
  { externalId: "yt-chem-thermodynamics", subject: "CHEMISTRY", chapterId: "chem-thermodynamics", chapterEn: "Thermodynamics", chapterTe: "ఉష్ణగతిక శాస్త్రం", query: "EAPCET Chemistry Thermodynamics one shot", medium: "te" },
  { externalId: "yt-chem-equilibrium", subject: "CHEMISTRY", chapterId: "chem-equilibrium-acids-bases", chapterEn: "Chemical Equilibrium and Acids-Bases", chapterTe: "రసాయన సమతాస్థితి మరియు ఆమ్లాలు-క్షారాలు", query: "EAPCET Chemistry Chemical Equilibrium one shot", medium: "en" },
  { externalId: "yt-chem-organic-basics", subject: "CHEMISTRY", chapterId: "chem-organic-basics", chapterEn: "Organic Chemistry: Basic Principles and Techniques", chapterTe: "కర్బన రసాయన శాస్త్రం: ప్రాథమిక సూత్రాలు", query: "EAPCET Chemistry GOC General Organic Chemistry one shot", medium: "en" },
  { externalId: "yt-chem-hydrocarbons", subject: "CHEMISTRY", chapterId: "chem-hydrocarbons", chapterEn: "Hydrocarbons", chapterTe: "హైడ్రోకార్బన్లు", query: "EAPCET Chemistry Hydrocarbons one shot", medium: "en" },
  { externalId: "yt-chem-solutions", subject: "CHEMISTRY", chapterId: "chem-solutions", chapterEn: "Solutions", chapterTe: "ద్రావణాలు", query: "EAPCET Chemistry Solutions one shot", medium: "te" },
  { externalId: "yt-chem-electrochem", subject: "CHEMISTRY", chapterId: "chem-electrochemistry-kinetics", chapterEn: "Electrochemistry and Chemical Kinetics", chapterTe: "విద్యుత్ రసాయన శాస్త్రం మరియు రసాయన గతిక శాస్త్రం", query: "EAPCET Chemistry Electrochemistry Chemical Kinetics one shot", medium: "en" },
  { externalId: "yt-chem-pblock", subject: "CHEMISTRY", chapterId: "chem-p-block", chapterEn: "p-Block Elements", chapterTe: "p-బ్లాక్ మూలకాలు", query: "EAPCET Chemistry p-Block Elements one shot", medium: "en" },
  { externalId: "yt-chem-carbonyls", subject: "CHEMISTRY", chapterId: "chem-alcohols-carbonyls", chapterEn: "Alcohols, Phenols, Ethers, Aldehydes, Ketones and Acids", chapterTe: "ఆల్కహాల్స్, ఫీనాల్స్, ఈథర్లు, ఆల్డిహైడ్లు, కీటోన్లు", query: "EAPCET Chemistry Aldehydes Ketones Carboxylic Acids one shot", medium: "en" },
];

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseIsoDurationMinutes(iso?: string): number | null {
  if (!iso) return null;
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return null;
  const hours = Number(m[1] ?? 0);
  const mins = Number(m[2] ?? 0);
  const secs = Number(m[3] ?? 0);
  return Math.max(1, Math.round(hours * 60 + mins + secs / 60));
}

async function fetchBestVideo(topic: TopicSpec, apiKey: string) {
  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=5&q=${encodeURIComponent(
    topic.query
  )}&key=${encodeURIComponent(apiKey)}`;
  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) {
    throw new Error(`YouTube search failed (${searchRes.status}) for ${topic.externalId}`);
  }
  const searchJson = (await searchRes.json()) as {
    items?: Array<{ id?: { videoId?: string } }>;
  };
  const ids = (searchJson.items ?? [])
    .map((i) => i.id?.videoId)
    .filter((id): id is string => Boolean(id));
  if (ids.length === 0) return null;

  const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${ids.join(
    ","
  )}&key=${encodeURIComponent(apiKey)}`;
  const detailsRes = await fetch(detailsUrl);
  if (!detailsRes.ok) return null;
  const detailsJson = (await detailsRes.json()) as {
    items?: Array<{
      id: string;
      snippet: { title: string; channelTitle: string };
      contentDetails?: { duration?: string };
      status?: { embeddable?: boolean; privacyStatus?: string };
    }>;
  };

  const valid = (detailsJson.items ?? []).find(
    (v) => v.status?.embeddable !== false && v.status?.privacyStatus === "public"
  );
  if (!valid) return null;

  return {
    externalId: topic.externalId,
    subject: topic.subject,
    chapterId: topic.chapterId,
    chapterEn: topic.chapterEn,
    chapterTe: topic.chapterTe,
    titleEn: decodeHtml(valid.snippet.title),
    titleTe: decodeHtml(valid.snippet.title),
    creator: decodeHtml(valid.snippet.channelTitle),
    medium: topic.medium,
    youtubeId: valid.id,
    youtubeUrl: `https://www.youtube.com/watch?v=${valid.id}`,
    durationMinutes: parseIsoDurationMinutes(valid.contentDetails?.duration),
    sourceTitle: `YouTube • ${decodeHtml(valid.snippet.channelTitle)}`,
    sourceUrl: `https://www.youtube.com/watch?v=${valid.id}`,
  };
}

async function main() {
  const cachePath = path.resolve(process.cwd(), "prisma/data/eapcet-videos.json");
  const fromCache = process.argv.includes("--from-cache");
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  let records: Array<NonNullable<Awaited<ReturnType<typeof fetchBestVideo>>>> = [];

  if (fromCache && fs.existsSync(cachePath)) {
    records = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    console.log(`Loaded ${records.length} videos from cache.`);
  } else {
    if (!apiKey) {
      throw new Error("YOUTUBE_API_KEY is required (or pass --from-cache).");
    }
    for (const topic of TOPICS) {
      const rec = await fetchBestVideo(topic, apiKey);
      if (rec) {
        records.push(rec);
        console.log(`Fetched [${rec.subject}] ${rec.chapterEn}: ${rec.titleEn} (${rec.youtubeId})`);
      } else {
        console.warn(`No embeddable video found for ${topic.externalId}`);
      }
    }
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(records, null, 2) + "\n");
    console.log(`Saved ${records.length} videos to ${cachePath}`);
  }

  for (const r of records) {
    await prisma.playlist.upsert({
      where: { externalId: r.externalId },
      create: {
        ...r,
        embedCheckedAt: new Date(),
        status: "PUBLISHED",
        isSample: false,
      },
      update: {
        ...r,
        embedCheckedAt: new Date(),
        status: "PUBLISHED",
        isSample: false,
      },
    });
  }

  console.log(`Upserted ${records.length} real embeddable EAPCET video lessons.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
