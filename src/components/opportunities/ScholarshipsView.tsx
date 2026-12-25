"use client";

import { useState } from "react";
import { Bookmark, CheckCircle2, ExternalLink, Search } from "lucide-react";

export interface ScholarshipItem {
  id: string;
  title: string;
  sponsor: string;
  states: string[];
  level: string;
  awardTerms: string;
  eligibility: string;
  documents: string[];
  deadlineKind: string;
  closesAt: string | null;
  applicationUrl: string;
  sourceTitle: string;
  verifiedAt: string | null;
  isSample: boolean;
  saved: boolean;
  applied: boolean;
}

interface ScholarshipsViewProps {
  items: ScholarshipItem[];
  signedIn: boolean;
}

export function ScholarshipsView({
  items: initialItems,
  signedIn,
}: ScholarshipsViewProps) {
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [savedOnly, setSavedOnly] = useState(false);

  const filtered = items.filter((s) => {
    if (
      query &&
      !`${s.title} ${s.sponsor} ${s.eligibility}`
        .toLowerCase()
        .includes(query.toLowerCase())
    ) {
      return false;
    }
    if (stateFilter !== "ALL" && !s.states.includes(stateFilter)) return false;
    if (statusFilter === "OPEN" && s.deadlineKind === "CLOSED") return false;
    if (statusFilter === "ROLLING" && s.deadlineKind !== "ROLLING")
      return false;
    if (statusFilter === "CLOSED" && s.deadlineKind !== "CLOSED") return false;
    if (savedOnly && !s.saved) return false;
    return true;
  });

  const updateTrack = async (
    scholarshipId: string,
    patch: Partial<{ saved: boolean; applied: boolean }>
  ) => {
    if (!signedIn) return;
    const res = await fetch("/api/scholarships/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scholarshipId, ...patch }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((s) => (s.id === scholarshipId ? { ...s, ...patch } : s))
      );
    }
  };

  const savedCount = items.filter((s) => s.saved).length;
  const appliedCount = items.filter((s) => s.applied).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <header className="flex flex-col justify-between rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-[#EDFBE2] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#2E740E]">
              Verified Financial Aid
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Scholarships
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Official TS/AP &amp; national engineering portals, eligibility checklists, and deadlines in IST.
            </p>
          </div>

          {/* Filters */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-rule)] pt-4">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search scholarships"
                placeholder="Search by title, sponsor, or eligibility…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-h-[40px] w-full rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] pl-10 pr-4 text-xs text-[var(--ink-primary)] outline-none focus:border-[#111315]"
              />
            </div>

            <select
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="min-h-[40px] rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <option value="ALL">All states</option>
              <option value="AP">AP</option>
              <option value="TG">TG</option>
              <option value="NATIONAL">National</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <option value="ALL">All deadlines</option>
              <option value="OPEN">Open</option>
              <option value="ROLLING">Rolling</option>
              <option value="CLOSED">Closed</option>
            </select>

            {signedIn && (
              <button
                type="button"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly((v) => !v)}
                className={`min-h-[40px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                  savedOnly
                    ? "border-[#111315] bg-[#111315] text-white"
                    : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[#EDFBE2]/60"
                }`}
              >
                Saved only
              </button>
            )}
          </div>
        </header>

        {/* Lime-Green Aid Tracker Card */}
        <section className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#8BE148] via-[#65C92A] to-[#3B8B16] p-6 text-white shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              Aid Tracker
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
              Verified scholarships • {savedCount} saved • {appliedCount} applied
            </p>
          </div>
          <div className="rounded-2xl bg-black/15 px-3.5 py-2.5 text-xs font-medium">
            Always verify eligibility &amp; dates on the official portal link.
          </div>
        </section>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--ink-secondary)]">
          No verified scholarships match the current filters.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((s) => (
            <article
              key={s.id}
              className="flex flex-col justify-between rounded-[24px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
                      <span className="rounded-full bg-[#EDFBE2] px-2.5 py-0.5 text-[#2E740E]">
                        {s.states.join(", ")}
                      </span>
                      <span className="rounded-full bg-[var(--bg-paper)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                        {s.level}
                      </span>
                      <span className="rounded-full bg-[#111315] px-2.5 py-0.5 text-white">
                        {s.deadlineKind}
                      </span>
                      {s.isSample && (
                        <span className="rounded-full bg-[var(--accent-marigold)] px-2 py-0.5 text-[var(--accent-marigold-ink)]">
                          SAMPLE
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2.5 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                      {s.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{s.sponsor}</p>
                  </div>

                  <a
                    href={s.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#111315] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <span>Official portal</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                <dl className="mt-4 grid gap-3 border-y border-[var(--border-rule)] py-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="font-semibold text-[var(--ink-muted)]">Award</dt>
                    <dd className="mt-0.5 font-medium text-[var(--ink-primary)]">{s.awardTerms}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[var(--ink-muted)]">Eligibility</dt>
                    <dd className="mt-0.5 text-[var(--ink-secondary)]">{s.eligibility}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[var(--ink-muted)]">
                      Documents &amp; Deadline
                    </dt>
                    <dd className="mt-0.5 text-[var(--ink-secondary)]">
                      {s.documents.join(", ")} •{" "}
                      {s.closesAt
                        ? `${s.closesAt.slice(0, 10)} (IST)`
                        : s.deadlineKind}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-[var(--ink-muted)]">
                  Source: {s.sourceTitle}
                  {s.verifiedAt ? ` • Checked ${s.verifiedAt.slice(0, 10)}` : ""}
                </span>

                {signedIn && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-pressed={s.saved}
                      onClick={() => updateTrack(s.id, { saved: !s.saved })}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        s.saved
                          ? "border-[#111315] bg-[#111315] text-white"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          s.saved ? "fill-white text-white" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>{s.saved ? "Saved" : "Save"}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={s.applied}
                      onClick={() =>
                        updateTrack(s.id, { applied: !s.applied })
                      }
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        s.applied
                          ? "border-[#3B8B16] bg-[#EDFBE2] text-[#2E740E]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{s.applied ? "Marked applied" : "Mark applied"}</span>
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
