function formatUtcIcsDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function formatZonedIcsDate(date: Date, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(date).map((p) => [p.type, p.value])
  );
  return `${parts.year}${parts.month}${parts.day}T${parts.hour}${parts.minute}${parts.second}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export function buildEventIcs(event: {
  id: string;
  title: string;
  organizer: string;
  venue: string | null;
  mode: string;
  startsAt: Date;
  endsAt: Date;
  timezone: string;
  registrationUrl: string;
}): string {
  const tz = event.timezone || "Asia/Kolkata";
  const dtStamp = formatUtcIcsDate(new Date());
  const dtStart = formatZonedIcsDate(event.startsAt, tz);
  const dtEnd = formatZonedIcsDate(event.endsAt, tz);
  const location = event.venue ?? (event.mode === "ONLINE" ? "Online" : "TBD");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Margam//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:margam-event-${event.id}@margam.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=${tz}:${dtStart}`,
    `DTEND;TZID=${tz}:${dtEnd}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(`Organizer: ${event.organizer} | Register: ${event.registrationUrl}`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
}
