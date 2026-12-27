import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase-server";
import type {
  Book,
  BookStatus,
  BookWithChapters,
  ChapterSummary,
  ChapterTranslation,
  LatestChapterUpdate,
} from "@/types/database";

interface RawTranslation {
  title: string;
  language_code: string;
}

interface RawChapterRow {
  id: string;
  book_id: string;
  chapter_number: number;
  is_free: boolean;
  coin_price: number;
  is_published: boolean;
  created_at: string;
  chapter_translations?: RawTranslation[] | null;
}

function pickEnglishTitle(
  translations: RawTranslation[] | null | undefined,
  chapterNumber: number
): string {
  if (!translations || translations.length === 0) {
    return `Chapter ${chapterNumber}`;
  }
  const en = translations.find((t) => t.language_code === "en");
  return (en ?? translations[0])?.title || `Chapter ${chapterNumber}`;
}

export async function getPublishedBooks(): Promise<Book[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("books");

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("books")
      .select("id, slug, title, summary, cover_url, genres, status, created_at")
      .neq("status", "draft")
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as Book[];
  } catch {
    return [];
  }
}

export async function getPublishedBookSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("books");

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("books")
      .select("slug")
      .neq("status", "draft");

    if (error || !data) return [];
    return data.map((row) => row.slug).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getLatestUpdatedChapters(
  limit = 12
): Promise<LatestChapterUpdate[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("chapters", "books");

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("chapters")
      .select(
        `
        id,
        book_id,
        chapter_number,
        created_at,
        books!inner(id, slug, title, cover_url, status),
        chapter_translations(title, language_code)
      `
      )
      .eq("is_published", true)
      .neq("books.status", "draft")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((row) => {
      const bookData = Array.isArray(row.books) ? row.books[0] : row.books;
      const translations = row.chapter_translations as
        | RawTranslation[]
        | null
        | undefined;
      return {
        id: row.id,
        book_id: row.book_id,
        chapter_number: Number(row.chapter_number),
        created_at: row.created_at,
        chapter_title: pickEnglishTitle(
          translations,
          Number(row.chapter_number)
        ),
        book: {
          id: bookData.id,
          slug: bookData.slug,
          title: bookData.title,
          cover_url: bookData.cover_url,
          status: bookData.status as BookStatus,
        },
      };
    });
  } catch {
    return [];
  }
}

export async function getBookBySlug(
  slug: string
): Promise<BookWithChapters | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("books", `book-${slug}`);

  try {
    const supabase = createSupabasePublicClient();
    const { data: book, error } = await supabase
      .from("books")
      .select("id, slug, title, summary, cover_url, genres, status, created_at")
      .eq("slug", slug)
      .neq("status", "draft")
      .maybeSingle();

    if (error || !book) return null;

    const { data: chaptersData } = await supabase
      .from("chapters")
      .select(
        "id, book_id, chapter_number, is_free, coin_price, is_published, created_at, chapter_translations(title, language_code)"
      )
      .eq("book_id", book.id)
      .eq("is_published", true)
      .order("chapter_number", { ascending: true });

    const chapters: ChapterSummary[] = ((chaptersData ?? []) as RawChapterRow[])
      .map((ch) => ({
        id: ch.id,
        book_id: ch.book_id,
        chapter_number: Number(ch.chapter_number),
        is_free: ch.is_free,
        coin_price: ch.coin_price,
        is_published: ch.is_published,
        created_at: ch.created_at,
        title: pickEnglishTitle(
          ch.chapter_translations,
          Number(ch.chapter_number)
        ),
      }))
      .sort((a, b) => a.chapter_number - b.chapter_number);

    return {
      ...(book as Book),
      chapters,
    };
  } catch {
    return null;
  }
}

export interface ChapterReaderPayload {
  book: Book;
  chapter: ChapterSummary;
  translations: ChapterTranslation[];
  allChapters: ChapterSummary[];
  prevChapter: ChapterSummary | null;
  nextChapter: ChapterSummary | null;
}

export async function getChapterReaderData(
  slug: string,
  chapterNumberStr: string
): Promise<ChapterReaderPayload | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    "books",
    `book-${slug}`,
    `chapter-${slug}-${chapterNumberStr}`
  );

  const parsedNum = Number(chapterNumberStr);
  if (!Number.isFinite(parsedNum)) return null;

  const bookWithChapters = await getBookBySlug(slug);
  if (!bookWithChapters) return null;

  const chapterIndex = bookWithChapters.chapters.findIndex(
    (c) => Number(c.chapter_number) === parsedNum
  );
  if (chapterIndex === -1) return null;

  const chapter = bookWithChapters.chapters[chapterIndex];

  try {
    const supabase = createSupabasePublicClient();
    const { data: translationsData } = await supabase
      .from("chapter_translations")
      .select("id, chapter_id, language_code, title, content, created_at")
      .eq("chapter_id", chapter.id);

    const translations = (translationsData ?? []) as ChapterTranslation[];
    const prevChapter =
      chapterIndex > 0 ? bookWithChapters.chapters[chapterIndex - 1] : null;
    const nextChapter =
      chapterIndex < bookWithChapters.chapters.length - 1
        ? bookWithChapters.chapters[chapterIndex + 1]
        : null;

    const { chapters: allChapters, ...book } = bookWithChapters;

    return {
      book,
      chapter,
      translations,
      allChapters,
      prevChapter,
      nextChapter,
    };
  } catch {
    return null;
  }
}

export async function getPublishedBookAndChapterParams(): Promise<
  Array<{ slug: string; chapter: string }>
> {
  "use cache";
  cacheLife("hours");
  cacheTag("books", "chapters");

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("chapters")
      .select("chapter_number, books!inner(slug, status)")
      .eq("is_published", true)
      .neq("books.status", "draft")
      .limit(200);

    if (error || !data) return [];

    return data.map((row) => {
      const bookObj = Array.isArray(row.books) ? row.books[0] : row.books;
      return {
        slug: bookObj.slug,
        chapter: String(row.chapter_number),
      };
    });
  } catch {
    return [];
  }
}

export async function getSitemapEntries(): Promise<{
  books: Array<{ slug: string; created_at: string }>;
  chapters: Array<{
    slug: string;
    chapter_number: number;
    created_at: string;
  }>;
}> {
  "use cache";
  cacheLife("hours");
  cacheTag("books", "chapters");

  try {
    const supabase = createSupabasePublicClient();
    const [{ data: booksData }, { data: chaptersData }] = await Promise.all([
      supabase
        .from("books")
        .select("slug, created_at")
        .neq("status", "draft")
        .order("created_at", { ascending: false }),
      supabase
        .from("chapters")
        .select("chapter_number, created_at, books!inner(slug, status)")
        .eq("is_published", true)
        .neq("books.status", "draft")
        .order("created_at", { ascending: false }),
    ]);

    const books = (booksData ?? []) as Array<{
      slug: string;
      created_at: string;
    }>;

    const chapters = (chaptersData ?? []).map((row) => {
      const bookObj = Array.isArray(row.books) ? row.books[0] : row.books;
      return {
        slug: bookObj.slug as string,
        chapter_number: Number(row.chapter_number),
        created_at: row.created_at as string,
      };
    });

    return { books, chapters };
  } catch {
    return { books: [], chapters: [] };
  }
}
