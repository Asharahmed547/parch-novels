"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  Loader2,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { Book } from "@/types/database";

export interface AdminChapterRow {
  id: string;
  book_id: string;
  chapter_number: number;
  is_published: boolean;
  created_at: string;
  title: string;
  languages: string[];
}

interface AdminBookChaptersClientProps {
  book: Book;
  initialChapters: AdminChapterRow[];
}

export function AdminBookChaptersClient({
  book,
  initialChapters,
}: AdminBookChaptersClientProps) {
  const router = useRouter();
  const [chapters, setChapters] = useState<AdminChapterRow[]>(initialChapters);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmChapter, setConfirmChapter] = useState<AdminChapterRow | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  async function handleTogglePublish(chapter: AdminChapterRow) {
    setError(null);
    setBusyId(chapter.id);

    try {
      const nextState = !chapter.is_published;
      const res = await fetch(`/api/admin/chapters/${chapter.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: nextState }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status.");
      }

      setChapters((prev) =>
        prev.map((c) =>
          c.id === chapter.id ? { ...c, is_published: nextState } : c
        )
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDeleteChapter() {
    if (!confirmChapter) return;
    const chapter = confirmChapter;

    setError(null);
    setBusyId(chapter.id);

    try {
      const res = await fetch(`/api/admin/chapters/${chapter.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete chapter.");
      }
      setChapters((prev) => prev.filter((c) => c.id !== chapter.id));
      setConfirmChapter(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            Chapters: {book.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {chapters.length} total chapters &middot;{" "}
            {chapters.filter((c) => c.is_published).length} published
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/admin/books/${book.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold transition hover:border-[var(--accent)]"
          >
            <Edit3 className="h-4 w-4" />
            Edit Book
          </Link>
          <Link
            href={`/admin/chapters/new?bookId=${book.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <FilePlus2 className="h-4 w-4" />
            Add Chapter
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {chapters.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-serif text-base font-semibold">
              No chapters uploaded yet
            </p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Upload Chapter 1 in English and optionally auto-translate it.
            </p>
            <Link
              href={`/admin/chapters/new?bookId=${book.id}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              <FilePlus2 className="h-4 w-4" />
              Add First Chapter
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {chapters.map((chapter) => {
              const isBusy = busyId === chapter.id;
              return (
                <div
                  key={chapter.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                        Ch. {chapter.chapter_number}
                      </span>
                      <h2 className="truncate font-serif text-base font-semibold">
                        {chapter.title}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          chapter.is_published
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {chapter.is_published ? "Published" : "Draft"}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[var(--ink-muted)]">
                        Languages:
                      </span>
                      {chapter.languages.map((lang) => (
                        <span
                          key={lang}
                          className="rounded bg-[var(--surface-alt)] px-1.5 py-0.5 font-mono text-[11px] uppercase text-[var(--ink-muted)]"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTogglePublish(chapter)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : chapter.is_published ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      {chapter.is_published ? "Unpublish" : "Publish"}
                    </button>

                    <Link
                      href={`/admin/books/${book.id}/chapters/${chapter.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Link>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmChapter(chapter)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmChapter)}
        title={`Delete Chapter ${confirmChapter?.chapter_number ?? ""}?`}
        description={`This will permanently delete "${confirmChapter?.title ?? ""}" and all of its translations. This action cannot be undone.`}
        confirmLabel="Delete Chapter"
        busy={Boolean(confirmChapter && busyId === confirmChapter.id)}
        onConfirm={handleConfirmDeleteChapter}
        onCancel={() => setConfirmChapter(null)}
      />
    </div>
  );
}
