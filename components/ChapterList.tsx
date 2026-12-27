"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, BookOpenText, ChevronRight, Search } from "lucide-react";
import type { ChapterSummary } from "@/types/database";

interface ChapterListProps {
  bookSlug: string;
  chapters: ChapterSummary[];
}

function formatDate(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(dateIso));
  } catch {
    return "";
  }
}

export function ChapterList({ bookSlug, chapters }: ChapterListProps) {
  const [ascending, setAscending] = useState(true);
  const [filter, setFilter] = useState("");

  const displayedChapters = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const filtered = q
      ? chapters.filter(
          (c) =>
            String(c.chapter_number).includes(q) ||
            c.title.toLowerCase().includes(q)
        )
      : chapters;

    return [...filtered].sort((a, b) =>
      ascending
        ? a.chapter_number - b.chapter_number
        : b.chapter_number - a.chapter_number
    );
  }, [chapters, ascending, filter]);

  return (
    <section
      aria-labelledby="chapters-heading"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BookOpenText className="h-5 w-5 text-[var(--accent)]" />
          <h2
            id="chapters-heading"
            className="font-serif text-xl font-bold text-[var(--ink)]"
          >
            Table of Contents
          </h2>
          <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-muted)]">
            {chapters.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {chapters.length > 8 && (
            <div className="relative flex-1 sm:w-52 sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Find chapter..."
                aria-label="Filter chapters"
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setAscending((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--accent)] sm:text-sm"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[var(--accent)]" />
            {ascending ? "Oldest First" : "Newest First"}
          </button>
        </div>
      </div>

      {displayedChapters.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
          {chapters.length === 0
            ? "No chapters have been published for this novel yet."
            : "No chapters match your search."}
        </p>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2">
          {displayedChapters.map((chapter) => (
            <li key={chapter.id}>
              <Link
                href={`/books/${bookSlug}/${chapter.chapter_number}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 transition hover:border-[var(--accent)] hover:bg-[var(--surface-alt)]"
              >
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] sm:text-base">
                    <span className="font-mono text-xs font-medium text-[var(--accent)]">
                      Ch. {chapter.chapter_number}
                    </span>{" "}
                    <span className="mx-1 text-[var(--border)]">&middot;</span>
                    {chapter.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {formatDate(chapter.created_at)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
