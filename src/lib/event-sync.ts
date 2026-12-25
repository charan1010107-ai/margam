import type { PrismaClient } from "@prisma/client";
import { isPublicHttpUrlSyntax } from "@/lib/url-safety";

interface DevpostHackathon {
  id: number;
  title: string;
  url: string;
  organization_name?: string;
  submission_period_dates?: string;
  displayed_location?: { location?: string };
  themes?: Array<{ name: string }>;
}

function parseDevpostDates(raw?: string): { startsAt: Date; endsAt: Date } | null {
  if (!raw) return null;
  const parts = raw.split(" - ").map((s) => s.trim());
  if (parts.length !== 2) return null;

  const end = new Date(parts[1]!);
  if (Number.isNaN(end.getTime())) return null;

  // Handle "Jan 05 - 07, 2027" or "Nov 11 - Dec 20, 2026" where start lacks year
  let startStr = parts[0]!;
  if (!/\b20\d{2}\b/.test(startStr)) {
    const yearMatch = /\b(20\d{2})\b/.exec(parts[1]!);
    if (yearMatch) {
      if (/^\d+$/.test(startStr)) {
        const monthMatch = /^([A-Za-z]+)/.exec(parts[1]!);
        startStr = `${monthMatch?.[1] ?? "Jan"} ${startStr}, ${yearMatch[1]}`;
      } else {
        startStr = `${startStr}, ${yearMatch[1]}`;
      }
    }
  }
  const start = new Date(startStr);
  if (Number.isNaN(start.getTime())) return null;

  // Set end to end-of-day UTC
  end.setUTCHours(18, 29, 0, 0);
  return { startsAt: start, endsAt: end };
}

function mapTags(themes: Array<{ name: string }> | undefined): string[] {
  const tags = new Set<string>(["Coding"]);
  for (const t of themes ?? []) {
    const lower = t.name.toLowerCase();
    if (lower.includes("ai") || lower.includes("machine") || lower.includes("data")) {
      tags.add("AI & Data Science");
    } else if (lower.includes("robot") || lower.includes("iot") || lower.includes("hardware")) {
      tags.add("Robotics");
    } else if (lower.includes("web") || lower.includes("cloud")) {
      tags.add("Web & Cloud");
    } else if (lower.includes("health") || lower.includes("bio")) {
      tags.add("Biotech & Health");
    } else if (lower.includes("design") || lower.includes("social")) {
      tags.add("Entrepreneurship");
    }
  }
  return Array.from(tags);
}

export async function syncLiveEvents(prisma: PrismaClient): Promise<{
  upserted: number;
  sources: { devpost: number; codeforces: number; codechef: number };
}> {
  const now = new Date();
  let upserted = 0;
  const sources = {
    devpost: 0,
    codeforces: 0,
    codechef: 0,
  };

  // 1. Devpost Open & Upcoming High School Hackathons (Intermediate / Class 11–12 eligible)
  const syncedDevpostIds: string[] = [];
  for (const page of [1, 2]) {
    try {
      const res = await fetch(
        `https://devpost.com/api/hackathons?status[]=upcoming&status[]=open&themes[]=High+School&per_page=30&page=${page}`,
        { signal: AbortSignal.timeout(10_000) }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as { hackathons?: DevpostHackathon[] };
      for (const h of json.hackathons ?? []) {
        if (!h.title || !h.url || !isPublicHttpUrlSyntax(h.url)) continue;
        const dates = parseDevpostDates(h.submission_period_dates);
        if (!dates || dates.endsAt.getTime() < now.getTime()) continue;

        const loc = h.displayed_location?.location?.trim() || "Online";
        const isOnline = loc.toLowerCase() === "online";
        const externalId = `devpost-${h.id}`;
        syncedDevpostIds.push(externalId);

        await prisma.eventListing.upsert({
          where: { externalId },
          create: {
            externalId,
            titleEn: h.title.slice(0, 180),
            titleTe: h.title.slice(0, 180),
            organizer: (h.organization_name || "Devpost Community").slice(0, 120),
            type: "Hackathon",
            tags: mapTags(h.themes),
            ageRules: "High School / Class 11–12 & Pre-University",
            mode: isOnline ? "ONLINE" : "IN_PERSON",
            district: isOnline ? null : loc.slice(0, 80),
            venue: isOnline ? "Online (Devpost)" : loc.slice(0, 120),
            startsAt: dates.startsAt,
            endsAt: dates.endsAt,
            timezone: "Asia/Kolkata",
            feeTerms: "Free registration",
            registrationUrl: h.url,
            sourceTitle: "Devpost High School Hackathons API",
            sourceUrl: h.url,
            rightsBasis: "Public Hackathon Directory Feed",
            verifiedAt: now,
            status: "PUBLISHED",
            isSample: false,
            isCanceled: false,
          },
          update: {
            titleEn: h.title.slice(0, 180),
            titleTe: h.title.slice(0, 180),
            ageRules: "High School / Class 11–12 & Pre-University",
            startsAt: dates.startsAt,
            endsAt: dates.endsAt,
            verifiedAt: now,
            status: "PUBLISHED",
            isSample: false,
            isCanceled: false,
          },
        });
        upserted += 1;
        sources.devpost += 1;
      }
    } catch {
      // Continue remaining pages/sources
    }
  }

  // Remove stale or non-High-School Devpost hackathons from previous syncs
  await prisma.eventListing.deleteMany({
    where: {
      externalId: {
        startsWith: "devpost-",
        ...(syncedDevpostIds.length > 0 ? { notIn: syncedDevpostIds } : {}),
      },
    },
  });

  // 2. Codeforces Upcoming Rated Contests
  try {
    const res = await fetch("https://codeforces.com/api/contest.list?gym=false", {
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        result?: Array<{
          id: number;
          name: string;
          phase: string;
          startTimeSeconds?: number;
          durationSeconds?: number;
        }>;
      };
      for (const c of (json.result ?? []).filter((x) => x.phase === "BEFORE")) {
        if (!c.startTimeSeconds) continue;
        const startsAt = new Date(c.startTimeSeconds * 1000);
        const endsAt = new Date(
          (c.startTimeSeconds + (c.durationSeconds ?? 7200)) * 1000
        );
        const url = `https://codeforces.com/contests/${c.id}`;
        const externalId = `cf-contest-${c.id}`;
        await prisma.eventListing.upsert({
          where: { externalId },
          create: {
            externalId,
            titleEn: c.name,
            titleTe: c.name,
            organizer: "Codeforces",
            type: "Competition",
            tags: ["Coding", "Mathematics"],
            ageRules: "Open to all students",
            mode: "ONLINE",
            district: null,
            venue: "Codeforces Online Platform",
            startsAt,
            endsAt,
            timezone: "Asia/Kolkata",
            feeTerms: "Free participation",
            registrationUrl: url,
            sourceTitle: "Codeforces Public Contest API",
            sourceUrl: url,
            rightsBasis: "Public Contest API",
            verifiedAt: now,
            status: "PUBLISHED",
            isSample: false,
            isCanceled: false,
          },
          update: {
            titleEn: c.name,
            startsAt,
            endsAt,
            verifiedAt: now,
            status: "PUBLISHED",
          },
        });
        upserted += 1;
        sources.codeforces += 1;
      }
    }
  } catch {
    // Non-fatal
  }

  // 3. CodeChef Upcoming Contests
  try {
    const res = await fetch("https://www.codechef.com/api/list/contests/all", {
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        future_contests?: Array<{
          contest_code: string;
          contest_name: string;
          contest_start_date_iso: string;
          contest_end_date_iso: string;
        }>;
      };
      for (const c of json.future_contests ?? []) {
        const startsAt = new Date(c.contest_start_date_iso);
        const endsAt = new Date(c.contest_end_date_iso);
        if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) continue;
        const url = `https://www.codechef.com/${c.contest_code}`;
        const externalId = `cc-${c.contest_code}`;
        await prisma.eventListing.upsert({
          where: { externalId },
          create: {
            externalId,
            titleEn: c.contest_name,
            titleTe: c.contest_name,
            organizer: "CodeChef",
            type: "Competition",
            tags: ["Coding", "Mathematics"],
            ageRules: "Open to all students",
            mode: "ONLINE",
            district: null,
            venue: "CodeChef Online Platform",
            startsAt,
            endsAt,
            timezone: "Asia/Kolkata",
            feeTerms: "Free participation",
            registrationUrl: url,
            sourceTitle: "CodeChef Public Contests API",
            sourceUrl: url,
            rightsBasis: "Public Contest API",
            verifiedAt: now,
            status: "PUBLISHED",
            isSample: false,
            isCanceled: false,
          },
          update: {
            titleEn: c.contest_name,
            startsAt,
            endsAt,
            verifiedAt: now,
            status: "PUBLISHED",
          },
        });
        upserted += 1;
        sources.codechef += 1;
      }
    }
  } catch {
    // Non-fatal
  }

  return { upserted, sources };
}
