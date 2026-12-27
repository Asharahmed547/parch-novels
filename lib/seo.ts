import type { Book, ChapterSummary } from "@/types/database";

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    return `https://${vercel.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function buildCanonicalUrl(path: string): string {
  const base = getSiteUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function truncateDescription(
  text: string | null | undefined,
  maxLength = 158
): string {
  const fallback =
    "Read captivating web novels and serialized fiction for free on Parch Novels.";
  if (!text) return fallback;
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

export function buildBookJsonLd(book: Book, chapterCount: number) {
  const url = buildCanonicalUrl(`/books/${book.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    description: truncateDescription(book.summary, 300),
    url,
    image: book.cover_url || undefined,
    genre: book.genres?.length ? book.genres : undefined,
    numberOfPages: chapterCount || undefined,
    publisher: {
      "@type": "Organization",
      name: "Parch Novels",
      url: getSiteUrl(),
    },
    isAccessibleForFree: true,
    inLanguage: "en",
  };
}

export function buildChapterJsonLd(params: {
  book: Book;
  chapter: ChapterSummary;
  chapterTitle: string;
  languageCode: string;
  excerpt: string;
}) {
  const { book, chapter, chapterTitle, languageCode, excerpt } = params;
  const chapterUrl = buildCanonicalUrl(
    `/books/${book.slug}/${chapter.chapter_number}`
  );
  const bookUrl = buildCanonicalUrl(`/books/${book.slug}`);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${book.title} - Chapter ${chapter.chapter_number}: ${chapterTitle}`,
    name: chapterTitle,
    description: truncateDescription(excerpt, 200),
    url: chapterUrl,
    datePublished: chapter.created_at,
    dateModified: chapter.created_at,
    inLanguage: languageCode,
    isAccessibleForFree: true,
    image: book.cover_url || undefined,
    isPartOf: {
      "@type": "Book",
      name: book.title,
      url: bookUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "Parch Novels",
      url: getSiteUrl(),
    },
  };
}
