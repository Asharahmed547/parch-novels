"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import type { Book, BookStatus } from "@/types/database";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
}

interface AdminBookFormProps {
  mode: "create" | "edit";
  initialBook?: Book;
}

export function AdminBookForm({ mode, initialBook }: AdminBookFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialBook?.title ?? "");
  const [slug, setSlug] = useState(initialBook?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    mode === "edit"
  );
  const [summary, setSummary] = useState(initialBook?.summary ?? "");
  const [genresText, setGenresText] = useState(
    (initialBook?.genres ?? []).join(", ")
  );
  const [status, setStatus] = useState<BookStatus>(
    initialBook?.status ?? "ongoing"
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(
    initialBook?.cover_url ?? null
  );

  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverInfo, setCoverInfo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedGenres = genresText
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugManuallyEdited) {
      setSlug(toSlug(value));
    }
  }

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setCoverInfo(null);
    setUploadingCover(true);

    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.4,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
        fileType: "image/webp",
        initialQuality: 0.85,
      });

      const baseSlug = toSlug(slug || title || "novel-cover");
      const fileName = `${baseSlug}-${Date.now()}.webp`;

      const supabase = createSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage
        .from("books-cover")
        .upload(fileName, compressed, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("books-cover").getPublicUrl(fileName);

      setCoverUrl(publicUrl);
      const kb = Math.max(1, Math.round(compressed.size / 1024));
      setCoverInfo(`Compressed to WebP (${kb} KB) and uploaded.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload cover image."
      );
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/books"
          : `/api/admin/books/${initialBook!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const cleanedSlug = toSlug(slug || title);
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: cleanedSlug,
          summary,
          genres: parsedGenres,
          status,
          cover_url: coverUrl,
        }),
      });

      const data = (await res.json()) as { book?: Book; error?: string };
      if (!res.ok || !data.book) {
        throw new Error(data.error || "Failed to save book.");
      }

      router.push(`/admin/books/${data.book.id}/chapters`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            {mode === "create" ? "Create New Novel" : `Edit: ${initialBook?.title}`}
          </h1>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[260px_1fr]"
      >
        {/* Cover Upload Card */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <p className="mb-3 text-sm font-semibold">Cover Art</p>
          <div className="mx-auto w-44 lg:w-full">
            <BookCover src={coverUrl} title={title || "Book Cover"} />
          </div>

          <div className="mt-4 space-y-2.5">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold transition hover:border-[var(--accent)]">
              {uploadingCover ? (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              ) : (
                <ImagePlus className="h-4 w-4 text-[var(--accent)]" />
              )}
              <span>
                {uploadingCover ? "Compressing & Uploading..." : "Upload Cover"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingCover}
                onChange={handleCoverUpload}
                className="sr-only"
              />
            </label>

            {coverUrl && (
              <button
                type="button"
                onClick={() => {
                  setCoverUrl(null);
                  setCoverInfo(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/30 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Cover
              </button>
            )}

            {coverInfo && (
              <p className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{coverInfo}</span>
              </p>
            )}

            <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Images are automatically converted to WebP client-side before
              uploading to the <code>books-cover</code> bucket.
            </p>
          </div>
        </div>

        {/* Book Metadata Card */}
        <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
          <div>
            <label
              htmlFor="book-title"
              className="mb-1.5 block text-sm font-medium"
            >
              Title *
            </label>
            <input
              id="book-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., The Lost Heir of Aurelia"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="book-slug"
                  className="block text-sm font-medium"
                >
                  URL Slug *
                </label>
                {slugManuallyEdited && title.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlugManuallyEdited(false);
                      setSlug(toSlug(title));
                    }}
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Sync from title
                  </button>
                )}
              </div>
              <input
                id="book-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(sanitizeSlugInput(e.target.value));
                }}
                onBlur={() => setSlug((prev) => toSlug(prev))}
                placeholder="the-lost-heir-of-aurelia"
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 font-mono text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-status"
                className="mb-1.5 block text-sm font-medium"
              >
                Publication Status
              </label>
              <select
                id="book-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as BookStatus)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="draft">Draft (Hidden from public)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="book-genres"
              className="mb-1.5 block text-sm font-medium"
            >
              Genres (comma-separated)
            </label>
            <input
              id="book-genres"
              type="text"
              value={genresText}
              onChange={(e) => setGenresText(e.target.value)}
              placeholder="Fantasy, Adventure, Mystery, Progression"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
            {parsedGenres.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parsedGenres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-0.5 text-xs font-medium"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="book-summary"
              className="mb-1.5 block text-sm font-medium"
            >
              Synopsis / Summary
            </label>
            <textarea
              id="book-summary"
              rows={6}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Write a compelling synopsis for readers and search engines..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-sm leading-relaxed focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
            <Link
              href="/admin"
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || uploadingCover}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving
                ? "Saving..."
                : mode === "create"
                ? "Create Book & Add Chapters"
                : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
