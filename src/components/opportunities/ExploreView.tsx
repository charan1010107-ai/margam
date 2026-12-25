"use client";

import { useState } from "react";
import {
  Bookmark,
  CalendarPlus,
  ExternalLink,
  Flag,
  MapPin,
  Search,
} from "lucide-react";

export interface EventItem {
  id: string;
  title: string;
  organizer: string;
  type: string;
  tags: string[];
  ageRules: string;
  mode: string;
  district: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string;
  timezone: string;
  feeTerms: string;
  registrationUrl: string;
  sourceTitle: string;
  verifiedAt: string | null;
  isSample: boolean;
  changeNote: string | null;
  saved: boolean;
  reportedSuspicious: boolean;
  matchReason: string | null;
}

interface ExploreViewProps {
  items: EventItem[];
  signedIn: boolean;
}

export function ExploreView({ items: initialItems, signedIn }: ExploreViewProps) {
  const [items, setItems] = useState(initialItems);
  const [tab, setTab] = useState<"FOR_YOU" | "ALL">(
    signedIn ? "FOR_YOU" : "ALL"
  );
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("ALL");

  const filtered = items.filter((e) => {
    if (e.reportedSuspicious) return false;
    if (tab === "FOR_YOU" && !e.matchReason && items.some((x) => x.matchReason)) {
      return false;
    }
    if (
      query &&
      !`${e.title} ${e.organizer} ${e.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase())
    ) {
      return false;
    }
    if (modeFilter !== "ALL" && e.mode !== modeFilter) return false;
    return true;
  });

  const updateTrack = async (
    eventId: string,
    patch: Partial<{ saved: boolean; reportedSuspicious: boolean }>
  ) => {
    if (!signedIn) return;
    const res = await fetch("/api/explore/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, ...patch }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((e) => (e.id === eventId ? { ...e, ...patch } : e))
      );
    }
  };

  const savedCount = items.filter((e) => e.saved && !e.reportedSuspicious).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <header className="flex flex-col justify-between rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[#EDFBE2] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#2E740E]">
                Hobbies, STEM &amp; Career
              </p>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                Events &amp; Workshops
              </h1>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Verified hackathons, IIT/ISRO outreach programs, and developer meetups for EAPCET &amp; B.Tech students.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={tab === "FOR_YOU"}
                onClick={() => setTab("FOR_YOU")}
                className={`min-h-[38px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                  tab === "FOR_YOU"
                    ? "border-[#111315] bg-[#111315] text-white"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[#EDFBE2]/60"
                }`}
              >
                For you
              </button>
              <button
                type="button"
                aria-pressed={tab === "ALL"}
                onClick={() => setTab("ALL")}
                className={`min-h-[38px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                  tab === "ALL"
                    ? "border-[#111315] bg-[#111315] text-white"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[#EDFBE2]/60"
                }`}
              >
                Browse all
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-rule)] pt-4">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search events"
                placeholder="Search by interest, organizer, or topic…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-h-[40px] w-full rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] pl-10 pr-4 text-xs text-[var(--ink-primary)] outline-none focus:border-[#111315]"
              />
            </div>

            <select
              aria-label="Filter by format"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="min-h-[40px] rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <option value="ALL">All formats</option>
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">In person</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
        </header>

        {/* Lime-Green Events Summary Card */}
        <section className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#8BE148] via-[#65C92A] to-[#3B8B16] p-6 text-white shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              STEM Radar
            </span>
            <span className="font-mono text-xs font-semibold text-white/90">
              {filtered.length} shown
            </span>
          </div>
          <div className="my-4">
            <p className="font-serif text-4xl font-semibold tabular-nums">
              {items.length}
            </p>
            <p className="mt-1 text-xs text-white/90">
              Upcoming events &amp; workshops • {savedCount} saved
            </p>
          </div>
          <div className="rounded-2xl bg-black/15 px-3.5 py-2.5 text-xs font-medium">
            Export any event directly to your calendar (.ics) in IST.
          </div>
        </section>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--ink-secondary)]">
          No upcoming events match your current filters.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((e) => (
            <article
              key={e.id}
              className="flex flex-col justify-between rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
                      <span className="rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[#2E740E]">
                        {e.type}
                      </span>
                      <span className="rounded-full bg-[#111315] px-2.5 py-0.5 text-white">
                        {e.mode}
                      </span>
                      {e.matchReason && (
                        <span className="rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[#2E740E]">
                          {e.matchReason}
                        </span>
                      )}
                      {e.isSample && (
                        <span className="rounded-full bg-[var(--accent-marigold)] px-2 py-0.5 text-[var(--accent-marigold-ink)]">
                          SAMPLE
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2.5 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                      {e.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {e.organizer} • {e.feeTerms} • {e.ageRules}
                    </p>
                    {e.saved && e.changeNote && (
                      <p className="mt-2 rounded-xl bg-[#EDFBE2] px-3 py-1.5 text-xs font-medium text-[#2E740E]">
                        Update on saved event: {e.changeNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={`/api/explore/${e.id}/ics`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add to calendar (.ics)</span>
                  </a>
                  <a
                    href={e.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111315] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <span>Register externally</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {e.venue ?? e.district ?? e.mode} •{" "}
                    {e.startsAt.slice(0, 16).replace("T", " ")} ({e.timezone})
                  </span>
                </span>

                {signedIn && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-pressed={e.saved}
                      onClick={() => updateTrack(e.id, { saved: !e.saved })}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                        e.saved
                          ? "border-[#111315] bg-[#111315] text-white"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          e.saved ? "fill-white text-white" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>{e.saved ? "Saved" : "Save"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTrack(e.id, { reportedSuspicious: true })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--border-rule)] px-3 text-xs font-medium text-[var(--error-rust)] hover:bg-[var(--error-bg)]"
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Report suspicious</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
