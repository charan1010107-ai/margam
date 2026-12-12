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

  return (
    <div className="space-y-8">
      <header className="border-b border-[var(--border-rule)] pb-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
          <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
          <span>Verified Financial Aid</span>
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
          Scholarships
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Official application links, eligibility notes, and deadlines in IST.
        </p>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search scholarships"
            placeholder="Search by title, sponsor, or eligibility…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filter by state"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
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
          className="min-h-[42px] rounded-xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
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
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              savedOnly
                ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                : "border-[var(--border-rule)] bg-[var(--bg-surface)]"
            }`}
          >
            Saved only
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No verified scholarships match the current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => (
            <article
              key={s.id}
              className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                    <span>{s.states.join(", ")}</span>
                    <span>•</span>
                    <span>{s.level}</span>
                    <span>•</span>
                    <span>{s.deadlineKind}</span>
                    {s.isSample && (
                      <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                    {s.title}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)]">{s.sponsor}</p>
                </div>

                <a
                  href={s.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-forest)] px-4 text-xs font-semibold text-[var(--accent-on-forest)] hover:bg-[var(--accent-forest-hover)]"
                >
                  <span>Official portal</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <dl className="mt-4 grid gap-3 border-y border-[var(--border-rule)] py-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Award</dt>
                  <dd className="mt-0.5 font-medium">{s.awardTerms}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Eligibility</dt>
                  <dd className="mt-0.5">{s.eligibility}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    Documents &amp; Deadline
                  </dt>
                  <dd className="mt-0.5">
                    {s.documents.join(", ")} •{" "}
                    {s.closesAt
                      ? `${s.closesAt.slice(0, 10)} (IST)`
                      : s.deadlineKind}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--ink-muted)]">
                  Source: {s.sourceTitle}
                  {s.verifiedAt ? ` • Checked ${s.verifiedAt.slice(0, 10)}` : ""}
                </span>

                {signedIn && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-pressed={s.saved}
                      onClick={() => updateTrack(s.id, { saved: !s.saved })}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          s.saved
                            ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                            : ""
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
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-3 text-xs font-medium ${
                        s.applied
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                          : "border-[var(--border-rule)]"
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
