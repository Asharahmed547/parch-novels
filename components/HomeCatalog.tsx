"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Filter,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";
import type { Book, LatestChapterUpdate } from "@/types/database";

interface HomeCatalogProps {
  books: Book[];
  latestChapters: LatestChapterUpdate[];
}

function formatDate(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(dateIso));
  } catch {
    return "";
  }
}

function StatusBadge({ status }: { status: Book["status"] }) {
  const isCompleted = status === "completed";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
        isCompleted
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
      }`}
    >
      {status}
    </span>
  );
}

export function HomeCatalog({ books, latestChapters }: HomeCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string>("All");

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    for (const book of books) {
      for (const g of book.genres ?? []) {
        if (g.trim()) set.add(g.trim());
      }
    }
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      const matchesGenre =
        selectedGenre === "All" ||
        (book.genres ?? []).some(
          (g) => g.toLowerCase() === selectedGenre.toLowerCase()
        );
      if (!matchesGenre) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        (book.summary ?? "").toLowerCase().includes(q) ||
        (book.genres ?? []).some((g) => g.toLowerCase().includes(q))
      );
    });
  }, [books, searchQuery, selectedGenre]);

  const featuredBook = books[0] ?? null;
  const isFiltering = searchQuery.trim() !== "" || selectedGenre !== "All";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Responsive Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[var(--ink)]"
          >
            <BrandLogo size="md" />
            <div>
              <span className="block font-serif text-lg font-bold leading-none tracking-tight sm:text-xl">
                Parch Novels
              </span>
              <span className="hidden text-[11px] text-[var(--ink-muted)] sm:block">
                Free Web Fiction Library
              </span>
            </div>
          </Link>

          <div className="order-3 flex w-full items-center gap-2 sm:order-2 sm:max-w-md sm:flex-1">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search novels, genres, summaries..."
                aria-label="Search novels"
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-8 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="order-2 flex items-center gap-2 sm:order-3">
            <Link
              href="#latest-chapters"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-alt)] hover:text-[var(--ink)] md:inline-flex"
            >
              Latest Updates
            </Link>
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero / Featured Novel */}
        {featuredBook && !isFiltering && (
          <section
            aria-label="Featured Novel"
            className="mb-10 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-8"
          >
            <div className="grid items-center gap-6 md:grid-cols-[200px_1fr] lg:grid-cols-[220px_1fr]">
              <Link
                href={`/books/${featuredBook.slug}`}
                className="group mx-auto w-40 sm:w-48 md:w-full"
              >
                <BookCover
                  src={featuredBook.cover_url}
                  title={featuredBook.title}
                  priority
                  sizes="(max-width: 768px) 192px, 220px"
                />
              </Link>

              <div className="flex flex-col items-start text-left">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                    <Sparkles className="h-3 w-3" />
                    Featured Novel
                  </span>
                  <StatusBadge status={featuredBook.status} />
                </div>

                <h1 className="mb-3 font-serif text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
                  <Link
                    href={`/books/${featuredBook.slug}`}
                    className="hover:text-[var(--accent)]"
                  >
                    {featuredBook.title}
                  </Link>
                </h1>

                <p className="mb-4 line-clamp-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
                  {featuredBook.summary ||
                    "Begin reading this serialized story for free on Parch Novels."}
                </p>

                {featuredBook.genres && featuredBook.genres.length > 0 && (
                  <div className="mb-5 flex flex-wrap gap-1.5">
                    {featuredBook.genres.slice(0, 5).map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => setSelectedGenre(genre)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/books/${featuredBook.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
                  >
                    Read Novel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Genre Filter Bar */}
        {allGenres.length > 1 && (
          <section aria-label="Filter by genre" className="mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                <Filter className="h-3.5 w-3.5" />
                Genres
              </span>
              {allGenres.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                      active
                        ? "bg-[var(--accent)] text-white shadow-sm"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Published Novels Grid */}
        <section aria-labelledby="catalog-heading" className="mb-14">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2
              id="catalog-heading"
              className="font-serif text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl"
            >
              {isFiltering ? "Matching Novels" : "Browse Library"}
            </h2>
            <span className="text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
              {filteredBooks.length}{" "}
              {filteredBooks.length === 1 ? "novel" : "novels"}
            </span>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-[var(--ink-muted)] opacity-60" />
              <h3 className="font-serif text-lg font-semibold text-[var(--ink)]">
                {books.length === 0
                  ? "No novels published yet"
                  : "No matching novels found"}
              </h3>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                {books.length === 0
                  ? "New stories are on their way. Check back soon!"
                  : "Try clearing your search or selecting a different genre."}
              </p>
              {isFiltering && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedGenre("All");
                  }}
                  className="mt-4 inline-flex items-center rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
              {filteredBooks.map((book) => (
                <article key={book.id} className="group flex flex-col">
                  <Link
                    href={`/books/${book.slug}`}
                    className="flex flex-col flex-1"
                  >
                    <BookCover src={book.cover_url} title={book.title} />
                    <div className="mt-2.5 flex flex-1 flex-col">
                      <div className="mb-1 flex items-center gap-1.5">
                        <StatusBadge status={book.status} />
                      </div>
                      <h3 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent)] sm:text-base">
                        {book.title}
                      </h3>
                      {book.genres && book.genres.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {book.genres.slice(0, 2).map((genre) => (
                            <span
                              key={genre}
                              className="rounded bg-[var(--surface-alt)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]"
                            >
                              {genre}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Latest Updated Chapters */}
        <section id="latest-chapters" aria-labelledby="latest-chapters-heading">
          <div className="mb-5 flex items-center gap-2">
            <Clock className="h-5 w-5 text-[var(--accent)]" />
            <h2
              id="latest-chapters-heading"
              className="font-serif text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl"
            >
              Latest Updated Chapters
            </h2>
          </div>

          {latestChapters.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--ink-muted)]">
              No chapters have been published yet.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {latestChapters.map((item) => (
                <Link
                  key={item.id}
                  href={`/books/${item.book.slug}/${item.chapter_number}`}
                  className="group flex items-center gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition hover:border-[var(--accent)] hover:shadow-sm"
                >
                  <div className="w-12 shrink-0">
                    <BookCover
                      src={item.book.cover_url}
                      title={item.book.title}
                      sizes="48px"
                      className="rounded-lg"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[var(--accent)]">
                      {item.book.title}
                    </p>
                    <p className="mt-0.5 truncate font-serif text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                      Ch. {item.chapter_number}: {item.chapter_title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      Updated {formatDate(item.created_at)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
