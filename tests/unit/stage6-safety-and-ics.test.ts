import { describe, expect, it } from "vitest";
import { isPublicHttpUrlSyntax } from "@/lib/url-safety";
import { buildEventIcs } from "@/lib/ics";

describe("Stage 6 | SSRF URL safety", () => {
  it("rejects private, loopback, metadata, and non-HTTP URLs", () => {
    expect(isPublicHttpUrlSyntax("http://127.0.0.1:8080")).toBe(false);
    expect(isPublicHttpUrlSyntax("http://169.254.169.254/latest")).toBe(false);
    expect(isPublicHttpUrlSyntax("http://10.0.0.1/admin")).toBe(false);
    expect(isPublicHttpUrlSyntax("http://192.168.1.1")).toBe(false);
    expect(isPublicHttpUrlSyntax("http://localhost:3000")).toBe(false);
    expect(isPublicHttpUrlSyntax("file:///etc/passwd")).toBe(false);
    expect(isPublicHttpUrlSyntax("https://jnanabhumi.ap.gov.in/")).toBe(true);
  });
});

describe("Stage 6 | ICS calendar export", () => {
  it("formats DTSTART and DTEND accurately in Asia/Kolkata", () => {
    const ics = buildEventIcs({
      id: "evt-1",
      title: "Robotics Workshop, AP",
      organizer: "Margam",
      venue: "Online",
      mode: "ONLINE",
      startsAt: new Date("2027-01-17T10:30:00Z"), // 16:00 IST
      endsAt: new Date("2027-01-17T12:30:00Z"), // 18:00 IST
      timezone: "Asia/Kolkata",
      registrationUrl: "https://example.org/reg",
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;TZID=Asia/Kolkata:20270117T160000");
    expect(ics).toContain("DTEND;TZID=Asia/Kolkata:20270117T180000");
    expect(ics).toContain("SUMMARY:Robotics Workshop\\, AP");
  });
});
