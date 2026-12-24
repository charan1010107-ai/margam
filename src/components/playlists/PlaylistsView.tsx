"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Play,
  Award,
  Clock,
  Search,
  X,
  ChevronUp,
  ChevronDown,
  Zap,
} from "lucide-react";

export interface PlaylistItem {
  id: string;
  subject: string;
  chapter: string;
  title: string;
  creator: string;
  medium: string;
  youtubeId: string;
  youtubeUrl: string;
  durationMinutes: number | null;
  sourceTitle: string;
  embedCheckedAt: string;
  isSample: boolean;
  saved: boolean;
  watched: boolean;
  mastered: boolean;
  positionSeconds: number;
}

interface PlaylistsViewProps {
  playlists: PlaylistItem[];
  consentActive: boolean;
  initialSubject?: string;
  initialSearch?: string;
}

export function PlaylistsView({
  playlists: initialPlaylists,
  consentActive,
  initialSubject = "ALL",
  initialSearch = "",
}: PlaylistsViewProps) {
  const [playlists, setPlaylists] = useState(initialPlaylists);
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubject);
  const [mediumFilter, setMediumFilter] = useState<string>("ALL");
  const [viewFilter, setViewFilter] = useState<"ALL" | "SAVED" | "CONTINUE">(
    "ALL"
  );
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [ytResults, setYtResults] = useState<
    Array<{
      youtubeId: string;
      youtubeUrl: string;
      title: string;
      creator: string;
      durationMinutes: number | null;
      durationSeconds?: number | null;
      format: "SHORT" | "FULL";
    }>
  >([]);
  const [ytFormatFilter, setYtFormatFilter] = useState<"ALL" | "FULL" | "SHORT">(
    "ALL"
  );
  const [shortsReelIndex, setShortsReelIndex] = useState<number | null>(null);
  const lastWheelAtRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const [searchingYt, setSearchingYt] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  const ytShorts = ytResults.filter((v) => v.format === "SHORT");

  useEffect(() => {
    if (shortsReelIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShortsReelIndex(null);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setShortsReelIndex((idx) =>
          idx === null ? null : Math.min(ytShorts.length - 1, idx + 1)
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setShortsReelIndex((idx) => (idx === null ? null : Math.max(0, idx - 1)));
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 20) return;
      const now = Date.now();
      if (now - lastWheelAtRef.current < 450) return;
      lastWheelAtRef.current = now;
      if (e.deltaY > 0) {
        setShortsReelIndex((idx) =>
          idx === null ? null : Math.min(ytShorts.length - 1, idx + 1)
        );
      } else {
        setShortsReelIndex((idx) => (idx === null ? null : Math.max(0, idx - 1)));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, [shortsReelIndex, ytShorts.length]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = playlists.filter((p) => {
    if (subjectFilter !== "ALL" && p.subject !== subjectFilter) return false;
    if (mediumFilter !== "ALL" && p.medium !== mediumFilter) return false;
    if (viewFilter === "SAVED" && !p.saved) return false;
    if (viewFilter === "CONTINUE" && !p.watched && p.positionSeconds === 0)
      return false;
    if (
      normalizedQuery &&
      !p.title.toLowerCase().includes(normalizedQuery) &&
      !p.chapter.toLowerCase().includes(normalizedQuery) &&
      !p.creator.toLowerCase().includes(normalizedQuery)
    ) {
      return false;
    }
    return true;
  });

  const runYtSearch = async (queryText: string, defaultFormat: "ALL" | "FULL" | "SHORT" = "ALL") => {
    const q = queryText.trim();
    if (q.length < 2) return;
    setSearchQuery(q);
    setYtFormatFilter(defaultFormat);
    setSearchingYt(true);
    setYtError(null);
    try {
      const res = await fetch(
        `/api/playlists/search?q=${encodeURIComponent(q)}&format=${defaultFormat}`
      );
      const data = (await res.json()) as {
        results?: typeof ytResults;
        error?: string;
      };
      if (!res.ok) {
        setYtError(data.error ?? "Unable to search YouTube right now.");
        setYtResults([]);
      } else {
        setYtResults(data.results ?? []);
      }
    } catch {
      setYtError("Network error while searching YouTube.");
    } finally {
      setSearchingYt(false);
    }
  };

  const handleYtSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runYtSearch(searchQuery);
  };

  const updateProgress = async (
    playlistId: string,
    patch: Partial<{
      saved: boolean;
      watched: boolean;
      mastered: boolean;
      lastVideoId: string;
      positionSeconds: number;
    }>
  ) => {
    if (!consentActive) return;
    const res = await fetch("/api/playlists/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playlistId, ...patch }),
    });
    if (res.ok) {
      setPlaylists((prev) =>
        prev.map((p) => (p.id === playlistId ? { ...p, ...patch } : p))
      );
    }
  };

  const watchedCount = playlists.filter((p) => p.watched).length;
  const masteredCount = playlists.filter((p) => p.mastered).length;
  const savedCount = playlists.filter((p) => p.saved).length;
  const pctWatched =
    playlists.length > 0 ? Math.round((watchedCount / playlists.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <header className="flex flex-col justify-between rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-7 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[#EDFBE2] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#2E740E]">
                Curated Video Lessons
              </p>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                Playlists
              </h1>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Official YouTube embeds load only when you click Play — zero autoplay, distraction-free prep.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["ALL", "SAVED", "CONTINUE"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={viewFilter === v}
                  onClick={() => setViewFilter(v)}
                  className={`min-h-[38px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                    viewFilter === v
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {v === "ALL" ? "All" : v === "SAVED" ? "Saved" : "Continue"}
                </button>
              ))}
            </div>
          </div>

          {/* Subject & Medium Filters */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-rule)] pt-4">
            <div className="flex flex-wrap gap-1.5">
              {["ALL", "MATHS", "PHYSICS", "CHEMISTRY"].map((sub) => (
                <button
                  key={sub}
                  type="button"
                  aria-pressed={subjectFilter === sub}
                  onClick={() => setSubjectFilter(sub)}
                  className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    subjectFilter === sub
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:bg-[#EDFBE2]/60"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", "All mediums"],
                  ["en", "English"],
                  ["te", "Telugu"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mediumFilter === m}
                  onClick={() => setMediumFilter(m)}
                  className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    mediumFilter === m
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:bg-[#EDFBE2]/60"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleYtSearch}
              className="flex min-w-[240px] flex-1 items-center gap-2 sm:max-w-sm"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chapter or YouTube EAPCET…"
                  aria-label="Search video lessons"
                  className="min-h-[36px] w-full rounded-full border border-[var(--border-rule)] bg-[var(--bg-paper)] pl-8 pr-8 text-xs text-[var(--ink-primary)] outline-none focus:border-[#111315]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery("");
                      setYtResults([]);
                      setYtError(null);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={searchingYt || searchQuery.trim().length < 2}
                className="inline-flex min-h-[36px] items-center rounded-full bg-[#111315] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                {searchingYt ? "Searching…" : "YouTube"}
              </button>
            </form>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Quick Formulas &amp; Tricks:
            </span>
            {[
              "EAPCET Maths Tricks & Shortcuts",
              "EAPCET Physics Formula Revision",
              "EAPCET Chemistry Named Reactions & Tricks",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={searchingYt}
                onClick={() => void runYtSearch(chip, "SHORT")}
                className="inline-flex items-center gap-1 rounded-full border border-[#3B8B16]/25 bg-[#EDFBE2]/70 px-3 py-1 text-[11px] font-semibold text-[#2E740E] transition-colors hover:bg-[#EDFBE2]"
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                <span>{chip}</span>
              </button>
            ))}
          </div>
        </header>

        {/* Lime-Green Video Progress Card */}
        <section className="flex flex-col justify-between rounded-[28px] bg-gradient-to-br from-[#8BE148] via-[#65C92A] to-[#3B8B16] p-6 text-white shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              Watch Progress
            </span>
            <span className="font-mono text-xs font-semibold text-white/90">
              {pctWatched}%
            </span>
          </div>
          <div className="my-4">
            <p className="font-serif text-4xl font-semibold tabular-nums">
              {watchedCount}
              <span className="text-xl font-normal text-white/80">
                /{playlists.length}
              </span>
            </p>
            <p className="mt-1 text-xs text-white/90">
              Lessons watched • {masteredCount} mastered • {savedCount} saved
            </p>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/15">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${pctWatched}%` }}
            />
          </div>
        </section>
      </div>

      {ytError && (
        <div className="rounded-2xl border border-[var(--error-rust)]/30 bg-[var(--error-bg)] px-4 py-3 text-xs text-[var(--error-rust)]">
          {ytError}
        </div>
      )}

      {ytResults.length > 0 && (
        <section className="space-y-4 rounded-[28px] border border-[#3B8B16]/30 bg-[#EDFBE2]/45 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
                YouTube Search Results
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Embeddable EAPCET lessons &amp; quick shorts for &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ytShorts.length > 0 && consentActive && (
                <button
                  type="button"
                  onClick={() => setShortsReelIndex(0)}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#65C92A] px-3.5 text-xs font-bold text-[#111315] shadow-sm transition-transform hover:scale-105"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Shorts Reel ({ytShorts.length})</span>
                </button>
              )}
              {(
                [
                  ["ALL", "All"],
                  ["FULL", "Full Lessons"],
                  ["SHORT", "Quick Shorts"],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={ytFormatFilter === code}
                  onClick={() => setYtFormatFilter(code)}
                  className={`min-h-[32px] rounded-full border px-3 text-xs font-semibold transition-colors ${
                    ytFormatFilter === code
                      ? "border-[#111315] bg-[#111315] text-white"
                      : "border-[var(--border-rule)] bg-white text-[var(--ink-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setYtResults([])}
                className="min-h-[32px] rounded-full border border-[var(--border-rule)] bg-white px-3 text-xs font-semibold text-[var(--ink-primary)]"
              >
                Close results
              </button>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {ytResults
              .filter((v) => ytFormatFilter === "ALL" || v.format === ytFormatFilter)
              .map((v) => {
              const embedKey = `yt-search-${v.youtubeId}`;
              const embedActive = activeEmbedId === embedKey;
              return (
                <article
                  key={v.youtubeId}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          v.format === "SHORT"
                            ? "bg-[#EDFBE2] text-[#2E740E] ring-1 ring-[#3B8B16]/25"
                            : "bg-[#111315] text-white"
                        }`}
                      >
                        {v.format === "SHORT" ? "Quick Short" : "Full Lesson"}
                      </span>
                      {v.durationSeconds ? (
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {v.durationSeconds < 60
                            ? `${v.durationSeconds}s`
                            : `${v.durationMinutes} min`}
                        </span>
                      ) : null}
                    </div>
                    <div className="overflow-hidden rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)]">
                      {embedActive && consentActive ? (
                        <div className="aspect-video w-full">
                          <iframe
                            title={v.title}
                            src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}`}
                            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <div className="relative aspect-video w-full overflow-hidden bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
                            alt={v.title}
                            className="h-full w-full object-cover opacity-85"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <button
                              type="button"
                              disabled={!consentActive}
                              onClick={() => {
                                if (v.format === "SHORT") {
                                  const shortIdx = ytShorts.findIndex(
                                    (s) => s.youtubeId === v.youtubeId
                                  );
                                  if (shortIdx >= 0) {
                                    setShortsReelIndex(shortIdx);
                                    return;
                                  }
                                }
                                setActiveEmbedId(embedKey);
                              }}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111315]/95 px-4 text-xs font-semibold text-white shadow-md hover:bg-[#111315] disabled:opacity-50"
                            >
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {!consentActive
                                  ? "Consent required"
                                  : v.format === "SHORT"
                                    ? "Watch Short"
                                    : "Play"}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-[var(--ink-primary)]">
                      {v.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      {v.creator}
                      {v.durationMinutes ? ` • ${v.durationMinutes} min` : ""}
                    </p>
                  </div>
                  <a
                    href={v.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#2E740E] hover:underline"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--ink-secondary)]">
          No playlists match the selected filters.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((p) => {
            const embedActive = activeEmbedId === p.id;
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-[28px] border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#EDFBE2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#2E740E]">
                      {p.subject} • {p.chapter} • {p.medium.toUpperCase()}
                    </span>
                    {p.isSample && (
                      <span className="rounded-full bg-[var(--accent-marigold)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                    {p.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    By {p.creator}
                    {p.durationMinutes ? (
                      <span className="ml-2 inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {p.durationMinutes} min
                      </span>
                    ) : null}
                  </p>

                  {/* Explicit interaction YouTube player */}
                  <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-paper)]">
                    {embedActive && consentActive ? (
                      <div className="aspect-video w-full">
                        <iframe
                          title={p.title}
                          src={`https://www.youtube-nocookie.com/embed/${p.youtubeId}?start=${p.positionSeconds}`}
                          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      </div>
                    ) : (
                      <div className="relative aspect-video w-full overflow-hidden bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.ytimg.com/vi/${p.youtubeId}/hqdefault.jpg`}
                          alt={p.title}
                          className="h-full w-full object-cover opacity-85"
                        />
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/35 p-4 text-center">
                          <button
                            type="button"
                            disabled={!consentActive}
                            onClick={() => {
                              setActiveEmbedId(p.id);
                              void updateProgress(p.id, {
                                lastVideoId: p.youtubeId,
                              });
                            }}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#111315] px-5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 disabled:opacity-50"
                          >
                            <Play className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {consentActive
                                ? "Load YouTube lesson"
                                : "Active consent required to embed"}
                            </span>
                          </button>
                          <a
                            href={p.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#111315] hover:bg-white"
                          >
                            <span>Open directly on YouTube</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress & Practice Controls */}
                <div className="mt-4 space-y-3 border-t border-[var(--border-rule)] pt-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={p.saved}
                      onClick={() => updateProgress(p.id, { saved: !p.saved })}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        p.saved
                          ? "border-[#111315] bg-[#111315] text-white"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          p.saved ? "fill-white text-white" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>{p.saved ? "Saved" : "Save"}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={p.watched}
                      onClick={() =>
                        updateProgress(p.id, { watched: !p.watched })
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        p.watched
                          ? "border-[#3B8B16] bg-[#EDFBE2] text-[#2E740E]"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{p.watched ? "Watched" : "Mark watched"}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={p.mastered}
                      onClick={() =>
                        updateProgress(p.id, {
                          mastered: !p.mastered,
                          watched: true,
                        })
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        p.mastered
                          ? "border-[#111315] bg-[#111315] text-white"
                          : "border-[var(--border-rule)] bg-[var(--bg-paper)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{p.mastered ? "Mastered" : "Mark mastered"}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>
                      Source: {p.sourceTitle} • Checked{" "}
                      {p.embedCheckedAt.slice(0, 10)}
                    </span>
                    <Link
                      href="/tests"
                      className="font-semibold text-[#2E740E] hover:underline"
                    >
                      Practice chapter →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {/* Vertical YouTube Shorts Reel Modal */}
      {shortsReelIndex !== null && ytShorts[shortsReelIndex] && consentActive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="EAPCET Shorts Reel"
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(e) => {
            const startY = touchStartYRef.current;
            const endY = e.changedTouches[0]?.clientY ?? null;
            touchStartYRef.current = null;
            if (startY === null || endY === null) return;
            const diff = startY - endY;
            if (Math.abs(diff) < 40) return;
            if (diff > 0) {
              setShortsReelIndex((idx) =>
                idx === null ? null : Math.min(ytShorts.length - 1, idx + 1)
              );
            } else {
              setShortsReelIndex((idx) =>
                idx === null ? null : Math.max(0, idx - 1)
              );
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D0F]/95 p-2 sm:p-4 backdrop-blur-md"
        >
          {/* Top-right Close button */}
          <button
            type="button"
            aria-label="Close Shorts Reel"
            onClick={() => setShortsReelIndex(null)}
            className="fixed right-5 top-5 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative flex w-full max-w-[920px] items-center justify-center gap-4 sm:gap-8">
            {/* Large YouTube-Shorts-style Video Frame */}
            <div className="relative h-[min(92vh,920px)] w-[min(760px,84vw)] overflow-hidden rounded-[24px] border border-white/15 bg-black shadow-2xl">
              <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-[#9BE75B] backdrop-blur-sm">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  EAPCET Short {shortsReelIndex + 1} / {ytShorts.length}
                </span>
              </div>

              <iframe
                key={ytShorts[shortsReelIndex]!.youtubeId}
                title={ytShorts[shortsReelIndex]!.title}
                src={`https://www.youtube-nocookie.com/embed/${ytShorts[shortsReelIndex]!.youtubeId}?autoplay=1&loop=1&playlist=${ytShorts[shortsReelIndex]!.youtubeId}&playsinline=1&rel=0`}
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />

              <div className="pointer-events-none absolute inset-x-0 bottom-12 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-5 pb-3 pt-10 text-white">
                <p className="line-clamp-2 text-sm font-semibold leading-snug drop-shadow">
                  {ytShorts[shortsReelIndex]!.title}
                </p>
                <div className="mt-1 flex items-center justify-between text-xs text-white/85">
                  <span>{ytShorts[shortsReelIndex]!.creator}</span>
                  <a
                    href={ytShorts[shortsReelIndex]!.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-[#9BE75B] backdrop-blur-sm hover:bg-white/25"
                  >
                    YouTube <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Up / Down Reel Controls */}
            <div className="flex flex-col gap-4">
              <button
                type="button"
                aria-label="Previous Short"
                disabled={shortsReelIndex === 0}
                onClick={() =>
                  setShortsReelIndex((idx) => (idx === null ? null : Math.max(0, idx - 1)))
                }
                className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white shadow-lg transition-all hover:bg-white/25 disabled:opacity-30"
              >
                <ChevronUp className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next Short"
                disabled={shortsReelIndex >= ytShorts.length - 1}
                onClick={() =>
                  setShortsReelIndex((idx) =>
                    idx === null ? null : Math.min(ytShorts.length - 1, idx + 1)
                  )
                }
                className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#65C92A] text-[#111315] shadow-lg transition-transform hover:scale-105 disabled:opacity-30"
              >
                <ChevronDown className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
