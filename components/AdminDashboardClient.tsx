"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Edit3,
  ExternalLink,
  Layers,
  Loader2,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { Book } from "@/types/database";

export interface AdminBookRow extends Book {
  totalChapters: number;
  publishedChapters: number;
}

interface AdminDashboardClientProps {
  initialBooks: AdminBookRow[];
}

export function AdminDashboardClient({
  initialBooks,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [books, setBooks] = useState<AdminBookRow[]>(initialBooks);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmBook, setConfirmBook] = useState<AdminBookRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalBooks = books.length;
  const draftBooks = books.filter((b) => b.status === "draft").length;
  const totalPublishedChapters = books.reduce(
    (sum, b) => sum + b.publishedChapters,
    0
  );

  async function handleConfirmDeleteBook() {
    if (!confirmBook) return;
    const book = confirmBook;

    setError(null);
    setDeletingId(book.id);

    try {
      const res = await fetch(`/api/admin/books/${book.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete book");
      }
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      setConfirmBook(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            Publishing Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Manage novels, cover art, chapters, and AI translations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/chapters/new"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold transition hover:border-[var(--accent)]"
          >
            <Layers className="h-4 w-4 text-[var(--accent)]" />
            Add Chapter
          </Link>
          <Link
            href="/admin/books/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <PlusCircle className="h-4 w-4" />
            New Book
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <section
        aria-label="Library statistics"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Total Books
          </p>
          <p className="mt-2 font-serif text-3xl font-bold">{totalBooks}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Published Chapters
          </p>
          <p className="mt-2 font-serif text-3xl font-bold">
            {totalPublishedChapters}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Draft Books
          </p>
          <p className="mt-2 font-serif text-3xl font-bold">{draftBooks}</p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Books Table / Cards */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h2 className="font-serif text-lg font-bold">All Novels</h2>
        </div>

        {books.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-[var(--ink-muted)] opacity-50" />
            <p className="font-serif text-base font-semibold">
              No novels created yet
            </p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Create your first novel to start publishing chapters.
            </p>
            <Link
              href="/admin/books/new"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              <PlusCircle className="h-4 w-4" />
              Create First Book
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {books.map((book) => (
              <div
                key={book.id}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 shrink-0">
                    <BookCover
                      src={book.cover_url}
                      title={book.title}
                      sizes="48px"
                      className="rounded-lg"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-serif text-base font-bold">
                        {book.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          book.status === "completed"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : book.status === "ongoing"
                            ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {book.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-xs text-[var(--ink-muted)]">
                      /books/{book.slug} &middot; {book.publishedChapters}{" "}
                      published / {book.totalChapters} total chapters
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {book.status !== "draft" && (
                    <Link
                      href={`/books/${book.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Link>
                  )}
                  <Link
                    href={`/admin/books/${book.id}/chapters`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Chapters
                  </Link>
                  <Link
                    href={`/admin/books/${book.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === book.id}
                    onClick={() => setConfirmBook(book)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                  >
                    {deletingId === book.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmBook)}
        title={`Delete "${confirmBook?.title ?? ""}"?`}
        description={`This will permanently delete this book along with its ${confirmBook?.totalChapters ?? 0} chapter(s) and all translations. This action cannot be undone.`}
        confirmLabel="Delete Book"
        busy={Boolean(deletingId)}
        onConfirm={handleConfirmDeleteBook}
        onCancel={() => setConfirmBook(null)}
      />
    </div>
  );
}
