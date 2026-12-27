"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe,
  List,
  Loader2,
  Minus,
  Plus,
  Settings2,
  X,
} from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  getLanguageInfo,
  isSupportedLanguage,
  type Book,
  type ChapterSummary,
  type ChapterTranslation,
  type LanguageCode,
} from "@/types/database";

type ReaderTheme = "light" | "sepia" | "dark";
type ReaderFont = "serif" | "sans";

interface ReaderPreferences {
  fontSize: number;
  fontFamily: ReaderFont;
  theme: ReaderTheme;
}

const DEFAULT_PREFS: ReaderPreferences = {
  fontSize: 18,
  fontFamily: "serif",
  theme: "light",
};

const PREFS_STORAGE_KEY = "parch-reader-prefs";

const THEME_STYLES: Record<
  ReaderTheme,
  {
    pageBg: string;
    barBg: string;
    text: string;
    muted: string;
    border: string;
    cardBg: string;
  }
> = {
  light: {
    pageBg: "bg-[#FAF7F2]",
    barBg: "bg-[#FAF7F2]/95",
    text: "text-[#1C1917]",
    muted: "text-[#57534E]",
    border: "border-[#E5DDD0]",
    cardBg: "bg-white",
  },
  sepia: {
    pageBg: "bg-[#F4ECD8]",
    barBg: "bg-[#F4ECD8]/95",
    text: "text-[#3D2E1E]",
    muted: "text-[#6E563D]",
    border: "border-[#DFD1B4]",
    cardBg: "bg-[#FAF4E6]",
  },
  dark: {
    pageBg: "bg-[#121110]",
    barBg: "bg-[#121110]/95",
    text: "text-[#E6E0D6]",
    muted: "text-[#9C948A]",
    border: "border-[#2B2723]",
    cardBg: "bg-[#1B1917]",
  },
};

interface ChapterReaderProps {
  book: Book;
  chapter: ChapterSummary;
  initialTranslations: ChapterTranslation[];
  allChapters: ChapterSummary[];
  prevChapter: ChapterSummary | null;
  nextChapter: ChapterSummary | null;
}

export function ChapterReader({
  book,
  chapter,
  initialTranslations,
  allChapters,
  prevChapter,
  nextChapter,
}: ChapterReaderProps) {
  const [translationsMap, setTranslationsMap] = useState<
    Partial<Record<LanguageCode, ChapterTranslation>>
  >(() => {
    const map: Partial<Record<LanguageCode, ChapterTranslation>> = {};
    for (const item of initialTranslations) {
      map[item.language_code] = item;
    }
    return map;
  });

  const [selectedLang, setSelectedLang] = useState<LanguageCode>("en");
  const [translating, setTranslating] = useState(false);
  const [translateNotice, setTranslateNotice] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showTocModal, setShowTocModal] = useState(false);

  const [prefs, setPrefs] = useState<ReaderPreferences>(() => {
    if (typeof window === "undefined") return DEFAULT_PREFS;
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ReaderPreferences>;
        return {
          fontSize:
            typeof parsed.fontSize === "number"
              ? Math.min(26, Math.max(14, parsed.fontSize))
              : DEFAULT_PREFS.fontSize,
          fontFamily: parsed.fontFamily === "sans" ? "sans" : "serif",
          theme:
            parsed.theme === "sepia" ||
            parsed.theme === "dark" ||
            parsed.theme === "light"
              ? parsed.theme
              : DEFAULT_PREFS.theme,
        };
      }
      const siteTheme = localStorage.getItem("parch-site-theme");
      if (siteTheme === "dark") {
        return { ...DEFAULT_PREFS, theme: "dark" };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PREFS;
  });

  const updatePrefs = useCallback(
    (updater: (prev: ReaderPreferences) => ReaderPreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
          document.documentElement.dataset.readerTheme = next.theme;
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const handleLanguageChange = useCallback(
    async (nextLang: LanguageCode) => {
      setTranslateNotice(null);

      if (translationsMap[nextLang]) {
        setSelectedLang(nextLang);
        return;
      }

      setSelectedLang(nextLang);
      setTranslating(true);

      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapterId: chapter.id,
            targetLanguage: nextLang,
          }),
        });

        const data = (await res.json()) as {
          translation?: ChapterTranslation;
          error?: string;
        };

        if (!res.ok || !data.translation) {
          throw new Error(data.error || "Translation failed");
        }

        setTranslationsMap((prev) => ({
          ...prev,
          [nextLang]: data.translation,
        }));
      } catch {
        setSelectedLang("en");
        setTranslateNotice(
          `Could not translate to ${getLanguageInfo(nextLang).label} right now. Showing English version.`
        );
      } finally {
        setTranslating(false);
      }
    },
    [chapter.id, translationsMap]
  );

  // Check optional ?lang= query param on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    if (!urlLang || !isSupportedLanguage(urlLang) || urlLang === "en") {
      return;
    }

    let cancelled = false;
    const targetLang = urlLang;
    const hasInitial = initialTranslations.some(
      (t) => t.language_code === targetLang
    );

    void (async () => {
      if (hasInitial) {
        await Promise.resolve();
        if (!cancelled) setSelectedLang(targetLang);
        return;
      }

      await Promise.resolve();
      if (cancelled) return;
      setSelectedLang(targetLang);
      setTranslating(true);

      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapterId: chapter.id,
            targetLanguage: targetLang,
          }),
        });

        const data = (await res.json()) as {
          translation?: ChapterTranslation;
          error?: string;
        };

        if (!res.ok || !data.translation) {
          throw new Error(data.error || "Translation failed");
        }

        if (!cancelled) {
          setTranslationsMap((prev) => ({
            ...prev,
            [targetLang]: data.translation,
          }));
        }
      } catch {
        if (!cancelled) {
          setSelectedLang("en");
          setTranslateNotice(
            `Could not translate to ${getLanguageInfo(targetLang).label} right now. Showing English version.`
          );
        }
      } finally {
        if (!cancelled) {
          setTranslating(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chapter.id, initialTranslations]);

  const activeTranslation =
    translationsMap[selectedLang] ??
    translationsMap.en ??
    initialTranslations[0] ??
    null;

  const langInfo = getLanguageInfo(selectedLang);
  const themeStyle = THEME_STYLES[prefs.theme];

  const paragraphs = useMemo(() => {
    if (!activeTranslation?.content) return [];
    const normalized = activeTranslation.content.replace(/\r\n/g, "\n").trim();
    const blocks = normalized.includes("\n\n")
      ? normalized.split(/\n\s*\n/)
      : normalized.split("\n");
    return blocks.map((p) => p.trim()).filter(Boolean);
  }, [activeTranslation]);

  const fontClass =
    prefs.fontFamily === "serif" ? "font-serif" : "font-sans";

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${themeStyle.pageBg} ${themeStyle.text}`}
    >
      {/* Top Reader Toolbar */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md ${themeStyle.barBg} ${themeStyle.border}`}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href={`/books/${book.slug}`}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition hover:border-[#9A3412] sm:text-sm ${themeStyle.border} ${themeStyle.cardBg}`}
              title={`Back to ${book.title}`}
            >
              <BookOpen className="h-4 w-4 text-[#9A3412] dark:text-[#EA8C3A]" />
              <span className="hidden max-w-[160px] truncate sm:inline">
                {book.title}
              </span>
              <span className="sm:hidden">Index</span>
            </Link>
            <span
              className={`hidden truncate text-xs sm:inline ${themeStyle.muted}`}
            >
              Ch. {chapter.chapter_number}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Language Switcher */}
            <div className="relative flex items-center">
              <Globe
                className={`pointer-events-none absolute left-2.5 h-3.5 w-3.5 ${themeStyle.muted}`}
              />
              <select
                aria-label="Select reading language"
                value={selectedLang}
                disabled={translating}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isSupportedLanguage(val)) {
                    void handleLanguageChange(val);
                  }
                }}
                className={`h-9 appearance-none rounded-lg border pl-8 pr-6 text-xs font-medium focus:border-[#9A3412] focus:outline-none sm:text-sm ${themeStyle.border} ${themeStyle.cardBg} ${themeStyle.text}`}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Settings Toggle */}
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              aria-label="Reader appearance settings"
              aria-expanded={showSettings}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition sm:px-3 sm:text-sm ${themeStyle.border} ${themeStyle.cardBg} ${
                showSettings ? "ring-2 ring-[#9A3412]/40" : ""
              }`}
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Display</span>
            </button>

            {/* Quick Chapter List Button */}
            <button
              type="button"
              onClick={() => setShowTocModal(true)}
              aria-label="Open chapter list"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition sm:px-3 sm:text-sm ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              <List className="h-4 w-4" />
              <span className="hidden md:inline">Chapters</span>
            </button>
          </div>
        </div>

        {/* Expandable Reader Display Controls */}
        {showSettings && (
          <div className={`border-t px-4 py-3 ${themeStyle.border} ${themeStyle.cardBg}`}>
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4">
              {/* Theme Switcher: Light / Sepia / Dark */}
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium ${themeStyle.muted}`}>
                  Theme
                </span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "light", label: "Light", swatch: "bg-[#FAF7F2] text-[#1C1917]" },
                      { id: "sepia", label: "Sepia", swatch: "bg-[#F4ECD8] text-[#3D2E1E]" },
                      { id: "dark", label: "Dark", swatch: "bg-[#181614] text-[#ECE7DF]" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updatePrefs((p) => ({ ...p, theme: item.id }))
                      }
                      className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${item.swatch} ${
                        prefs.theme === item.id
                          ? "border-[#9A3412] ring-2 ring-[#9A3412]/40"
                          : "border-black/15 dark:border-white/15"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family: Serif / Sans */}
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium ${themeStyle.muted}`}>
                  Font
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updatePrefs((p) => ({ ...p, fontFamily: "serif" }))
                    }
                    className={`rounded-lg border px-3 py-1 font-serif text-xs font-semibold ${themeStyle.border} ${
                      prefs.fontFamily === "serif"
                        ? "bg-[#9A3412] text-white"
                        : ""
                    }`}
                  >
                    Serif
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePrefs((p) => ({ ...p, fontFamily: "sans" }))
                    }
                    className={`rounded-lg border px-3 py-1 font-sans text-xs font-semibold ${themeStyle.border} ${
                      prefs.fontFamily === "sans"
                        ? "bg-[#9A3412] text-white"
                        : ""
                    }`}
                  >
                    Sans
                  </button>
                </div>
              </div>

              {/* Font Size: - / + */}
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium ${themeStyle.muted}`}>
                  Size
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease font size"
                    onClick={() =>
                      updatePrefs((p) => ({
                        ...p,
                        fontSize: Math.max(14, p.fontSize - 1),
                      }))
                    }
                    className={`flex h-7 w-7 items-center justify-center rounded-md border ${themeStyle.border}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono text-xs font-semibold">
                    {prefs.fontSize}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase font size"
                    onClick={() =>
                      updatePrefs((p) => ({
                        ...p,
                        fontSize: Math.min(26, p.fontSize + 1),
                      }))
                    }
                    className={`flex h-7 w-7 items-center justify-center rounded-md border ${themeStyle.border}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Reading Column */}
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        {/* Top Chapter Navigation */}
        <nav
          aria-label="Top chapter navigation"
          className="mb-8 flex items-center justify-between gap-2"
        >
          {prevChapter ? (
            <Link
              href={`/books/${book.slug}/${prevChapter.chapter_number}`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:border-[#9A3412] sm:text-sm ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Link>
          ) : (
            <span className="w-24" />
          )}

          <Link
            href={`/books/${book.slug}`}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:border-[#9A3412] sm:text-sm ${themeStyle.border} ${themeStyle.cardBg}`}
          >
            <List className="h-4 w-4" />
            Contents
          </Link>

          {nextChapter ? (
            <Link
              href={`/books/${book.slug}/${nextChapter.chapter_number}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9A3412] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#7C2D12] sm:text-sm"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="w-24" />
          )}
        </nav>

        {/* Translation Loading / Fallback Notice */}
        {translating && (
          <div
            role="status"
            className={`mb-6 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${themeStyle.border} ${themeStyle.cardBg}`}
          >
            <Loader2 className="h-4 w-4 animate-spin text-[#9A3412]" />
            <span>
              Translating Chapter {chapter.chapter_number} into{" "}
              <strong>{langInfo.label}</strong>...
            </span>
          </div>
        )}

        {translateNotice && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{translateNotice}</span>
          </div>
        )}

        {/* Chapter Content Article */}
        <article
          dir={langInfo.dir}
          lang={selectedLang}
          className="transition-opacity duration-200"
        >
          <header className={`mb-8 border-b pb-6 ${themeStyle.border}`}>
            <p className={`mb-1.5 text-xs font-semibold uppercase tracking-wider ${themeStyle.muted}`}>
              <Link href={`/books/${book.slug}`} className="hover:underline">
                {book.title}
              </Link>{" "}
              &middot; Chapter {chapter.chapter_number}
            </p>
            <h1 className="font-serif text-2xl font-bold leading-snug tracking-tight sm:text-3xl md:text-4xl">
              {activeTranslation?.title || chapter.title}
            </h1>
          </header>

          {paragraphs.length === 0 ? (
            <p className={`py-10 text-center text-base ${themeStyle.muted}`}>
              Chapter content is currently unavailable.
            </p>
          ) : (
            <div
              className={`space-y-5 leading-[1.85] ${fontClass}`}
              style={{ fontSize: `${prefs.fontSize}px` }}
            >
              {paragraphs.map((paragraph, idx) => (
                <p key={idx} className="break-words">
                  {paragraph}
                </p>
              ))}
            </div>
          )}
        </article>

        {/* Bottom Chapter Navigation (Desktop + Mobile) */}
        <nav
          aria-label="Bottom chapter navigation"
          className={`mt-12 flex flex-wrap items-center justify-between gap-3 border-t pt-8 ${themeStyle.border}`}
        >
          {prevChapter ? (
            <Link
              href={`/books/${book.slug}/${prevChapter.chapter_number}`}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition hover:border-[#9A3412] sm:flex-initial sm:px-5 ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev: Ch. {prevChapter.chapter_number}
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          <Link
            href={`/books/${book.slug}`}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition hover:border-[#9A3412] ${themeStyle.border} ${themeStyle.cardBg}`}
          >
            <List className="h-4 w-4" />
            Table of Contents
          </Link>

          {nextChapter ? (
            <Link
              href={`/books/${book.slug}/${nextChapter.chapter_number}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#9A3412] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C2D12] sm:flex-initial"
            >
              Next: Ch. {nextChapter.chapter_number}
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href={`/books/${book.slug}`}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold sm:flex-initial ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              Back to Novel
            </Link>
          )}
        </nav>
      </main>

      {/* Mobile Thumb-Friendly Sticky Bottom Bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md sm:hidden ${themeStyle.barBg} ${themeStyle.border}`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-3 py-2">
          {prevChapter ? (
            <Link
              href={`/books/${book.slug}/${prevChapter.chapter_number}`}
              className={`flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border text-xs font-semibold ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Link>
          ) : (
            <span className="flex h-10 flex-1 items-center justify-center text-xs opacity-40">
              Start
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowTocModal(true)}
            className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${themeStyle.border} ${themeStyle.cardBg}`}
          >
            <List className="h-4 w-4" />
            Ch. {chapter.chapter_number}/{allChapters.length}
          </button>

          {nextChapter ? (
            <Link
              href={`/books/${book.slug}/${nextChapter.chapter_number}`}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-[#9A3412] text-xs font-semibold text-white"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href={`/books/${book.slug}`}
              className={`flex h-10 flex-1 items-center justify-center rounded-lg border text-xs font-semibold ${themeStyle.border} ${themeStyle.cardBg}`}
            >
              Finish
            </Link>
          )}
        </div>
      </div>

      {/* Table of Contents Modal */}
      {showTocModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chapter List"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
        >
          <div
            className={`max-h-[80vh] w-full max-w-lg overflow-hidden rounded-t-2xl border shadow-xl sm:rounded-2xl ${themeStyle.cardBg} ${themeStyle.border} ${themeStyle.text}`}
          >
            <div
              className={`flex items-center justify-between border-b px-5 py-4 ${themeStyle.border}`}
            >
              <div>
                <h2 className="font-serif text-lg font-bold">{book.title}</h2>
                <p className={`text-xs ${themeStyle.muted}`}>
                  {allChapters.length} published chapters
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTocModal(false)}
                aria-label="Close chapter list"
                className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[62vh] overflow-y-auto p-3">
              <ul className="space-y-1">
                {allChapters.map((item) => {
                  const isCurrent = item.id === chapter.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/books/${book.slug}/${item.chapter_number}`}
                        onClick={() => setShowTocModal(false)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition ${
                          isCurrent
                            ? "bg-[#9A3412] font-semibold text-white"
                            : "hover:bg-black/5 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono text-xs opacity-80">
                            Ch. {item.chapter_number}
                          </span>{" "}
                          &middot; {item.title}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
