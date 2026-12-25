export interface SubjectScoreStat {
  subject: "MATHS" | "PHYSICS" | "CHEMISTRY";
  correct: number;
  incorrect: number;
  skipped: number;
  total: number;
}

export interface RankPrediction {
  normalizedScore160: number;
  isProjected: boolean;
  rankBand: string;
  percentileEstimate: string;
  qualified: boolean;
  nextMilestoneScore: number | null;
  nextMilestoneLabel: string | null;
  marksNeededForNext: number;
  bestBoostSubject: "MATHS" | "PHYSICS" | "CHEMISTRY" | null;
  bestBoostPotential: number;
}

interface RankTier {
  minScore: number;
  rankBand: string;
  percentile: string;
  nextScore: number | null;
  nextLabel: string | null;
}

const RANK_TIERS: RankTier[] = [
  { minScore: 80, rankBand: "~1 – 3,700", percentile: "~98.5%+", nextScore: 100, nextLabel: "Top 1,000 zone (100+)" },
  { minScore: 75, rankBand: "~2,600 – 5,000", percentile: "~97.8%", nextScore: 80, nextLabel: "Under ~3,700" },
  { minScore: 70, rankBand: "~4,000 – 7,500", percentile: "~96.5%", nextScore: 75, nextLabel: "Under ~5,000" },
  { minScore: 65, rankBand: "~6,100 – 11,000", percentile: "~95.0%", nextScore: 70, nextLabel: "Under ~7,500" },
  { minScore: 60, rankBand: "~9,200 – 16,000", percentile: "~92.5%", nextScore: 65, nextLabel: "Under ~11,000" },
  { minScore: 55, rankBand: "~14,400 – 25,000", percentile: "~88.0%", nextScore: 60, nextLabel: "Under ~16,000" },
  { minScore: 50, rankBand: "~24,000 – 45,000", percentile: "~79.0%", nextScore: 55, nextLabel: "Under ~25,000" },
  { minScore: 45, rankBand: "~44,000 – 83,000", percentile: "~61.0%", nextScore: 50, nextLabel: "Under ~45,000" },
  { minScore: 40, rankBand: "~82,000 – 1,36,000", percentile: "~36.0%", nextScore: 45, nextLabel: "Under ~83,000" },
  { minScore: 0, rankBand: "~1,36,000+ (Below Qualifying)", percentile: "< 36%", nextScore: 40, nextLabel: "Qualifying Mark (25%)" },
];

export function predictEapcetRank(params: {
  score: number;
  maxScore: number;
  subjectStats: SubjectScoreStat[];
}): RankPrediction {
  const { score, maxScore, subjectStats } = params;
  const isProjected = maxScore !== 160;
  const rawNormalized =
    maxScore > 0 ? Math.round((Math.max(0, score) / maxScore) * 160) : 0;
  const normalizedScore160 = Math.min(160, Math.max(0, rawNormalized));

  const tier =
    RANK_TIERS.find((t) => normalizedScore160 >= t.minScore) ??
    RANK_TIERS[RANK_TIERS.length - 1]!;

  const marksNeededForNext =
    tier.nextScore !== null ? Math.max(0, tier.nextScore - normalizedScore160) : 0;

  let bestBoostSubject: "MATHS" | "PHYSICS" | "CHEMISTRY" | null = null;
  let bestBoostPotential = 0;
  for (const s of subjectStats) {
    const potential = s.incorrect + s.skipped;
    if (potential > bestBoostPotential) {
      bestBoostPotential = potential;
      bestBoostSubject = s.subject;
    }
  }

  return {
    normalizedScore160,
    isProjected,
    rankBand: tier.rankBand,
    percentileEstimate: tier.percentile,
    qualified: normalizedScore160 >= 40,
    nextMilestoneScore: tier.nextScore,
    nextMilestoneLabel: tier.nextLabel,
    marksNeededForNext,
    bestBoostSubject,
    bestBoostPotential,
  };
}
