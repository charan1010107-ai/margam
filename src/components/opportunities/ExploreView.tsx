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

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
            <span>Hobbies, STEM &amp; Career</span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            Events &amp; Workshops
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={tab === "FOR_YOU"}
            onClick={() => setTab("FOR_YOU")}
            className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold ${
              tab === "FOR_YOU"
                ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                : "border-[var(--border-rule)] bg-[var(--bg-surface)]"
            }`}
          >
            For you
          </button>
          <button
            type="button"
            aria-pressed={tab === "ALL"}
            onClick={() => setTab("ALL")}
            className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold ${
              tab === "ALL"
                ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                : "border-[var(--border-rule)] bg-[var(--bg-surface)]"
            }`}
          >
            Browse all
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search by interest, organizer, or topic…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filter by format"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
        >
          <option value="ALL">All formats</option>
          <option value="ONLINE">Online</option>
          <option value="IN_PERSON">In person</option>
          <option value="HYBRID">Hybrid</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No upcoming events match your current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((e) => (
            <article
              key={e.id}
              className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                    <span>{e.type}</span>
                    <span>•</span>
                    <span>{e.mode}</span>
                    {e.matchReason && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--accent-forest)]">
                        {e.matchReason}
                      </span>
                    )}
                    {e.isSample && (
                      <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                    {e.title}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)]">
                    {e.organizer} • {e.feeTerms} • {e.ageRules}
                  </p>
                  {e.saved && e.changeNote && (
                    <p className="mt-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--accent-forest)]">
                      Update on saved event: {e.changeNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/api/explore/${e.id}/ics`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add to calendar (.ics)</span>
                  </a>
                  <a
                    href={e.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)]"
                  >
                    <span>Register externally</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4 text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {e.venue ?? e.district ?? e.mode} •{" "}
                  {e.startsAt.slice(0, 16).replace("T", " ")} ({e.timezone})
                </span>

                {signedIn && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-pressed={e.saved}
                      onClick={() => updateTrack(e.id, { saved: !e.saved })}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          e.saved
                            ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                            : ""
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
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium text-[var(--error-rust)]"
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
