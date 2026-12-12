"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Play,
  Award,
  Clock,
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
}

export function PlaylistsView({
  playlists: initialPlaylists,
  consentActive,
}: PlaylistsViewProps) {
  const [playlists, setPlaylists] = useState(initialPlaylists);
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [mediumFilter, setMediumFilter] = useState<string>("ALL");
  const [viewFilter, setViewFilter] = useState<"ALL" | "SAVED" | "CONTINUE">(
    "ALL"
  );
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);

  const filtered = playlists.filter((p) => {
    if (subjectFilter !== "ALL" && p.subject !== subjectFilter) return false;
    if (mediumFilter !== "ALL" && p.medium !== mediumFilter) return false;
    if (viewFilter === "SAVED" && !p.saved) return false;
    if (viewFilter === "CONTINUE" && !p.watched && p.positionSeconds === 0)
      return false;
    return true;
  });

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

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-rule)] pb-5">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
            <span className="h-[2px] w-5 bg-[var(--pencil-line)]" aria-hidden="true" />
            <span>Curated Lessons</span>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
            Playlists
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Official YouTube embeds load only when you click Play—no autoplay.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "SAVED", "CONTINUE"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={viewFilter === v}
              onClick={() => setViewFilter(v)}
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold ${
                viewFilter === v
                  ? "border-[var(--accent-forest)] bg-[var(--accent-forest)] text-[var(--accent-on-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
              }`}
            >
              {v === "ALL" ? "All" : v === "SAVED" ? "Saved" : "Continue"}
            </button>
          ))}
        </div>
      </header>

      {/* Subject & Medium Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "MATHS", "PHYSICS", "CHEMISTRY"].map((sub) => (
            <button
              key={sub}
              type="button"
              aria-pressed={subjectFilter === sub}
              onClick={() => setSubjectFilter(sub)}
              className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium ${
                subjectFilter === sub
                  ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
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
              className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium ${
                mediumFilter === m
                  ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                  : "border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No playlists match the selected filters.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((p) => {
            const embedActive = activeEmbedId === p.id;
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
                      {p.subject} • {p.chapter} • {p.medium.toUpperCase()}
                    </span>
                    {p.isSample && (
                      <span className="rounded-md bg-[var(--accent-marigold)] px-2 py-0.5 text-xs font-bold text-[var(--accent-marigold-ink)]">
                        SAMPLE
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 font-serif text-xl font-semibold text-[var(--ink-primary)]">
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
                  <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)]">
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
                      <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                        <button
                          type="button"
                          disabled={!consentActive}
                          onClick={() => {
                            setActiveEmbedId(p.id);
                            void updateProgress(p.id, {
                              lastVideoId: p.youtubeId,
                            });
                          }}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 text-sm font-semibold text-[var(--accent-on-forest)] disabled:opacity-50"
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
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-forest)] hover:underline"
                        >
                          <span>Open directly on YouTube</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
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
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          p.saved
                            ? "fill-[var(--accent-forest)] text-[var(--accent-forest)]"
                            : ""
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
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                        p.watched
                          ? "border-[var(--accent-forest)] bg-[var(--bg-subtle)] text-[var(--accent-forest)]"
                          : "border-[var(--border-rule)]"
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
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                        p.mastered
                          ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)] text-[var(--accent-marigold-ink)]"
                          : "border-[var(--border-rule)]"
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
                      className="font-semibold text-[var(--accent-forest)] hover:underline"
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
    </div>
  );
}
