"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Languages,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  TRANSLATABLE_LANGUAGES,
  getLanguageInfo,
  type Book,
  type ChapterTranslation,
  type LanguageCode,
} from "@/types/database";

type TranslationStepStatus = "pending" | "translating" | "done" | "error";

interface AdminChapterFormProps {
  mode: "create" | "edit";
  books: Array<Pick<Book, "id" | "title" | "slug">>;
  defaultBookId?: string;
  initialChapter?: {
    id: string;
    book_id: string;
    chapter_number: number;
    is_published: boolean;
    title: string;
    content: string;
  };
  initialTranslations?: ChapterTranslation[];
}

export function AdminChapterForm({
  mode,
  books,
  defaultBookId,
  initialChapter,
  initialTranslations = [],
}: AdminChapterFormProps) {
  const router = useRouter();

  const initialSelectedBookId =
    initialChapter?.book_id ?? defaultBookId ?? books[0]?.id ?? "";

  const [bookId, setBookId] = useState(initialSelectedBookId);
  const [chapterNumber, setChapterNumber] = useState<string>(
    initialChapter ? String(initialChapter.chapter_number) : "1"
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    initialChapter ? initialChapter.is_published : true
  );
  const [title, setTitle] = useState(initialChapter?.title ?? "");
  const [content, setContent] = useState(initialChapter?.content ?? "");
  const [loadingNextNumber, setLoadingNextNumber] = useState(false);

  const [saving, setSaving] = useState(false);
  const [translatingAll, setTranslatingAll] = useState(false);
  const [translationProgress, setTranslationProgress] = useState<
    Partial<Record<LanguageCode, TranslationStepStatus>>
  >({});
  const [savedChapterId, setSavedChapterId] = useState<string | null>(
    initialChapter?.id ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [translationsByLang, setTranslationsByLang] = useState<
    Partial<Record<LanguageCode, { title: string; content: string }>>
  >(() => {
    const map: Partial<
      Record<LanguageCode, { title: string; content: string }>
    > = {};
    for (const tr of initialTranslations) {
      if (tr.language_code !== "en") {
        map[tr.language_code] = { title: tr.title, content: tr.content };
      }
    }
    return map;
  });
  const [activeEditLang, setActiveEditLang] = useState<LanguageCode>("pt");
  const [savingSingleTrans, setSavingSingleTrans] = useState(false);
  const [retranslatingSingle, setRetranslatingSingle] = useState(false);

  // Auto-suggest next chapter number when book changes in create mode
  useEffect(() => {
    if (mode !== "create" || !bookId) return;

    let cancelled = false;
    async function fetchNextChapterNumber() {
      setLoadingNextNumber(true);
      try {
        const res = await fetch(
          `/api/admin/chapters?bookId=${encodeURIComponent(bookId)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { nextChapterNumber?: number };
        if (!cancelled && typeof data.nextChapterNumber === "number") {
          setChapterNumber(String(data.nextChapterNumber));
        }
      } catch {
        // ignore suggestion failure
      } finally {
        if (!cancelled) setLoadingNextNumber(false);
      }
    }

    void fetchNextChapterNumber();
    return () => {
      cancelled = true;
    };
  }, [bookId, mode]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const normalized = text.replace(/\r\n/g, "\n").trim();

      // If markdown heading on line 1 and title is currently empty, extract it
      const lines = normalized.split("\n");
      if (!title.trim() && lines[0]?.startsWith("# ")) {
        setTitle(lines[0].replace(/^#\s+/, "").trim());
        setContent(lines.slice(1).join("\n").trim());
      } else {
        setContent(normalized);
      }
    } catch {
      setError("Could not read the selected text file.");
    } finally {
      e.target.value = "";
    }
  }

  async function saveChapterRecord(forcePublish?: boolean): Promise<string> {
    const targetPublished =
      typeof forcePublish === "boolean" ? forcePublish : isPublished;

    const targetId = savedChapterId;
    const isUpdate = mode === "edit" || Boolean(targetId);

    const endpoint = isUpdate
      ? `/api/admin/chapters/${targetId}`
      : "/api/admin/chapters";
    const method = isUpdate ? "PATCH" : "POST";

    const res = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        book_id: bookId,
        chapter_number: Number(chapterNumber),
        is_published: targetPublished,
        title,
        content,
      }),
    });

    const data = (await res.json()) as {
      chapter?: { id: string };
      error?: string;
    };

    if (!res.ok || !data.chapter) {
      throw new Error(data.error || "Failed to save chapter.");
    }

    setSavedChapterId(data.chapter.id);
    if (typeof forcePublish === "boolean") {
      setIsPublished(forcePublish);
    }
    return data.chapter.id;
  }

  async function handleSaveOnly() {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      await saveChapterRecord();
      router.push(`/admin/books/${bookId}/chapters`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save chapter.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishAndAutoTranslate() {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    const initialMap: Partial<Record<LanguageCode, TranslationStepStatus>> = {};
    for (const code of TRANSLATABLE_LANGUAGES) {
      initialMap[code] = "pending";
    }
    setTranslationProgress(initialMap);

    try {
      const chapterId = await saveChapterRecord(true);
      setSaving(false);
      setTranslatingAll(true);

      let failedCount = 0;

      for (const langCode of TRANSLATABLE_LANGUAGES) {
        setTranslationProgress((prev) => ({
          ...prev,
          [langCode]: "translating",
        }));

        try {
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chapterId,
              targetLanguage: langCode,
              force: mode === "edit",
            }),
          });

          const data = (await res.json()) as {
            translation?: ChapterTranslation;
            error?: string;
          };

          if (!res.ok || !data.translation) {
            throw new Error(data.error || "Translation API error");
          }

          setTranslationsByLang((prev) => ({
            ...prev,
            [langCode]: {
              title: data.translation!.title,
              content: data.translation!.content,
            },
          }));

          setTranslationProgress((prev) => ({
            ...prev,
            [langCode]: "done",
          }));
        } catch {
          failedCount += 1;
          setTranslationProgress((prev) => ({
            ...prev,
            [langCode]: "error",
          }));
        }
      }

      router.refresh();

      if (failedCount === 0) {
        setSuccessMsg(
          "Chapter published and translated into all 6 languages!"
        );
      } else {
        setSuccessMsg(
          `Chapter published in English. ${TRANSLATABLE_LANGUAGES.length - failedCount}/${TRANSLATABLE_LANGUAGES.length} translations succeeded.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to publish and translate chapter."
      );
    } finally {
      setSaving(false);
      setTranslatingAll(false);
    }
  }

  async function handleRetranslateSingle(langCode: LanguageCode) {
    setError(null);
    setSuccessMsg(null);
    setRetranslatingSingle(true);

    try {
      const chapterId = await saveChapterRecord();
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId,
          targetLanguage: langCode,
          force: true,
        }),
      });

      const data = (await res.json()) as {
        translation?: ChapterTranslation;
        error?: string;
      };

      if (!res.ok || !data.translation) {
        throw new Error(data.error || "Re-translation failed.");
      }

      setTranslationsByLang((prev) => ({
        ...prev,
        [langCode]: {
          title: data.translation!.title,
          content: data.translation!.content,
        },
      }));

      setSuccessMsg(
        `${getLanguageInfo(langCode).label} translation updated via Gemini.`
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to re-translate chapter."
      );
    } finally {
      setRetranslatingSingle(false);
    }
  }

  async function handleSaveSingleTranslation(langCode: LanguageCode) {
    const entry = translationsByLang[langCode];
    if (!entry?.title.trim() || !entry?.content.trim()) {
      setError("Translation title and content cannot be empty.");
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setSavingSingleTrans(true);

    try {
      const chapterId = savedChapterId ?? (await saveChapterRecord());
      const res = await fetch(`/api/admin/chapters/${chapterId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          translationUpdate: {
            language_code: langCode,
            title: entry.title,
            content: entry.content,
          },
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to save translation.");
      }

      setSuccessMsg(`${getLanguageInfo(langCode).label} translation saved.`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save translation."
      );
    } finally {
      setSavingSingleTrans(false);
    }
  }

  const wordCount = content.trim()
    ? content.trim().split(/\s+/).length
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={bookId ? `/admin/books/${bookId}/chapters` : "/admin"}
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Chapters
        </Link>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">
          {mode === "create"
            ? "Upload New Chapter"
            : `Edit Chapter ${initialChapter?.chapter_number}`}
        </h1>
      </div>

      {books.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="font-serif text-lg font-semibold">
            Create a novel first
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            You need at least one book before adding chapters.
          </p>
          <Link
            href="/admin/books/new"
            className="mt-4 inline-flex items-center rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Create Book
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-300"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
              <Link
                href={`/admin/books/${bookId}/chapters`}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                View Chapters List
              </Link>
            </div>
          )}

          <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
            <div className="grid gap-4 sm:grid-cols-[1fr_160px_180px]">
              <div>
                <label
                  htmlFor="chapter-book"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Book *
                </label>
                <select
                  id="chapter-book"
                  value={bookId}
                  disabled={mode === "edit" || Boolean(savedChapterId)}
                  onChange={(e) => setBookId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none disabled:opacity-60"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="chapter-number"
                  className="mb-1.5 flex items-center justify-between text-sm font-medium"
                >
                  <span>Chapter # *</span>
                  {loadingNextNumber && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                  )}
                </label>
                <input
                  id="chapter-number"
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={chapterNumber}
                  onChange={(e) => setChapterNumber(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 font-mono text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <label className="flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-medium">
                  <span>Published</span>
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#9A3412]"
                  />
                </label>
              </div>
            </div>

            <div>
              <label
                htmlFor="chapter-title"
                className="mb-1.5 block text-sm font-medium"
              >
                English Chapter Title *
              </label>
              <input
                id="chapter-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., The Awakening in the Ashwood"
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="chapter-content"
                  className="flex items-center gap-2 text-sm font-medium"
                >
                  <FileText className="h-4 w-4 text-[var(--accent)]" />
                  English Chapter Content *
                  <span className="font-mono text-xs text-[var(--ink-muted)]">
                    ({wordCount.toLocaleString()} words)
                  </span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]">
                  <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Load .txt / .md
                  <input
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <textarea
                id="chapter-content"
                rows={16}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste chapter text here or upload a .txt / .md file. Separate paragraphs with blank lines."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 font-serif text-base leading-relaxed focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Auto-Translate Progress Panel */}
            {Object.keys(translationProgress).length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <Languages className="h-4 w-4 text-[var(--accent)]" />
                  Gemini Auto-Translation Status
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                  {TRANSLATABLE_LANGUAGES.map((code) => {
                    const status = translationProgress[code] ?? "pending";
                    const info = getLanguageInfo(code);
                    return (
                      <div
                        key={code}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold">
                          {info.label}
                        </span>
                        {status === "translating" && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                        )}
                        {status === "done" && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                        {status === "error" && (
                          <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                        )}
                        {status === "pending" && (
                          <span className="text-[10px] text-[var(--ink-muted)]">
                            Queued
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                disabled={saving || translatingAll || !title.trim() || !content.trim()}
                onClick={handleSaveOnly}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-semibold transition hover:border-[var(--accent)] disabled:opacity-50"
              >
                {saving && !translatingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Only (English)
              </button>

              <button
                type="button"
                disabled={saving || translatingAll || !title.trim() || !content.trim()}
                onClick={handlePublishAndAutoTranslate}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {translatingAll || saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {translatingAll
                  ? "Translating (6 Languages)..."
                  : mode === "edit"
                  ? "Publish & Re-Translate All"
                  : "Publish & Auto-Translate"}
              </button>
            </div>
          </div>

          {/* Per-Language Translation Inspector & Editor (Edit Mode or Once Saved) */}
          {(mode === "edit" || Boolean(savedChapterId)) && (
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-serif text-lg font-bold">
                    <Languages className="h-5 w-5 text-[var(--accent)]" />
                    Manage Translations
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Inspect, manually edit, or re-run Gemini AI translation for
                    individual languages.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TRANSLATABLE_LANGUAGES.map((code) => {
                  const info = getLanguageInfo(code);
                  const exists = Boolean(translationsByLang[code]);
                  const active = activeEditLang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setActiveEditLang(code)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <span>{info.label}</span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          exists
                            ? active
                              ? "bg-white"
                              : "bg-emerald-500"
                            : "bg-stone-400"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {(() => {
                const info = getLanguageInfo(activeEditLang);
                const current = translationsByLang[activeEditLang] ?? {
                  title: "",
                  content: "",
                };
                return (
                  <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        {info.label} ({info.nativeName}) &middot;{" "}
                        {translationsByLang[activeEditLang]
                          ? "Saved"
                          : "Not translated yet"}
                      </span>

                      <button
                        type="button"
                        disabled={
                          retranslatingSingle ||
                          savingSingleTrans ||
                          !title.trim() ||
                          !content.trim()
                        }
                        onClick={() => handleRetranslateSingle(activeEditLang)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-50"
                      >
                        {retranslatingSingle ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5 text-[var(--accent)]" />
                        )}
                        {translationsByLang[activeEditLang]
                          ? `Re-translate ${info.label}`
                          : `Translate to ${info.label}`}
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="tr-title"
                        className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
                      >
                        Translated Title
                      </label>
                      <input
                        id="tr-title"
                        type="text"
                        dir={info.dir}
                        value={current.title}
                        onChange={(e) =>
                          setTranslationsByLang((prev) => ({
                            ...prev,
                            [activeEditLang]: {
                              title: e.target.value,
                              content: prev[activeEditLang]?.content ?? "",
                            },
                          }))
                        }
                        placeholder={`No ${info.label} title yet`}
                        className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="tr-content"
                        className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
                      >
                        Translated Content
                      </label>
                      <textarea
                        id="tr-content"
                        rows={8}
                        dir={info.dir}
                        value={current.content}
                        onChange={(e) =>
                          setTranslationsByLang((prev) => ({
                            ...prev,
                            [activeEditLang]: {
                              title: prev[activeEditLang]?.title ?? "",
                              content: e.target.value,
                            },
                          }))
                        }
                        placeholder={`Click "Translate to ${info.label}" above or enter a translation manually`}
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-serif text-sm leading-relaxed focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={
                          savingSingleTrans ||
                          retranslatingSingle ||
                          !current.title.trim() ||
                          !current.content.trim()
                        }
                        onClick={() =>
                          handleSaveSingleTranslation(activeEditLang)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                      >
                        {savingSingleTrans ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save {info.label} Edit
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
