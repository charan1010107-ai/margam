/**
 * Server-side Asia/Kolkata (IST) calendar utilities.
 * All timestamps in DB are UTC; student study days are derived in IST.
 */

const IST_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getIstDateString(date: Date = new Date()): string {
  return IST_FORMATTER.format(date);
}

export function addDaysToIstDate(istDate: string, deltaDays: number): string {
  const [y, m, d] = istDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  return utc.toISOString().slice(0, 10);
}

export function getLastNDatesIst(
  count: number,
  endIstDate: string = getIstDateString()
): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(addDaysToIstDate(endIstDate, -i));
  }
  return dates;
}

export interface StreakDayCell {
  istDate: string;
  label: string;
  completed: boolean;
  beforeRegistration: boolean;
  isToday: boolean;
}

export interface StreakSummary {
  current: number;
  longest: number;
  last7Days: StreakDayCell[];
  last30Days: StreakDayCell[];
  activeDatesInMonth: string[];
  registrationIstDate: string | null;
}

const WEEKDAY_FMT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "narrow",
});

export function computeStreak(
  activityDates: string[],
  todayIst: string = getIstDateString(),
  registrationIstDate?: string | null
): StreakSummary {
  const regDate = registrationIstDate ?? null;
  const validDates = regDate
    ? activityDates.filter((d) => d >= regDate && d <= todayIst)
    : activityDates.filter((d) => d <= todayIst);

  const set = new Set(validDates);
  const yesterdayIst = addDaysToIstDate(todayIst, -1);

  // Yesterday's streak remains current until today ends; missed full day resets to 0.
  let current = 0;
  let cursor = set.has(todayIst)
    ? todayIst
    : set.has(yesterdayIst)
      ? yesterdayIst
      : null;

  while (cursor && set.has(cursor)) {
    current += 1;
    cursor = addDaysToIstDate(cursor, -1);
  }

  // Longest streak across all sorted unique dates since registration
  const sorted = Array.from(set).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (prev && addDaysToIstDate(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prev = d;
  }

  const buildCell = (d: string): StreakDayCell => {
    const [y, m, day] = d.split("-").map(Number);
    const labelDate = new Date(
      Date.UTC(y ?? 2026, (m ?? 1) - 1, day ?? 1, 6, 0, 0)
    );
    return {
      istDate: d,
      label: WEEKDAY_FMT.format(labelDate),
      completed: set.has(d),
      beforeRegistration: regDate ? d < regDate : false,
      isToday: d === todayIst,
    };
  };

  const last7Days = getLastNDatesIst(7, todayIst).map(buildCell);
  const last30Days = getLastNDatesIst(30, todayIst).map(buildCell);

  const monthPrefix = todayIst.slice(0, 7);
  const activeDatesInMonth = sorted.filter((d) => d.startsWith(monthPrefix));

  return {
    current,
    longest,
    last7Days,
    last30Days,
    activeDatesInMonth,
    registrationIstDate: regDate,
  };
}
