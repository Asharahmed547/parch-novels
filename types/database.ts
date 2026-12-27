export type UserRole = "reader" | "admin";

export type BookStatus = "ongoing" | "completed" | "draft";

export type LanguageCode = "en" | "pt" | "es" | "fr" | "de" | "ar" | "hi";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  coins_balance: number;
  created_at: string;
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  cover_url: string | null;
  genres: string[];
  status: BookStatus;
  created_at: string;
}

export interface Chapter {
  id: string;
  book_id: string;
  chapter_number: number;
  is_free: boolean;
  coin_price: number;
  is_published: boolean;
  created_at: string;
}

export interface ChapterTranslation {
  id: string;
  chapter_id: string;
  language_code: LanguageCode;
  title: string;
  content: string;
  created_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  book_id: string;
  chapter_id: string;
  order_id: string | null;
  status: string;
  created_at: string;
}

export interface ChapterSummary {
  id: string;
  book_id: string;
  chapter_number: number;
  is_free: boolean;
  coin_price: number;
  is_published: boolean;
  created_at: string;
  title: string;
}

export interface BookWithChapters extends Book {
  chapters: ChapterSummary[];
}

export interface LatestChapterUpdate {
  id: string;
  book_id: string;
  chapter_number: number;
  created_at: string;
  chapter_title: string;
  book: {
    id: string;
    slug: string;
    title: string;
    cover_url: string | null;
    status: BookStatus;
  };
}

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", nativeName: "English", dir: "ltr" },
  { code: "pt", label: "Portuguese", nativeName: "Português", dir: "ltr" },
  { code: "es", label: "Spanish", nativeName: "Español", dir: "ltr" },
  { code: "fr", label: "French", nativeName: "Français", dir: "ltr" },
  { code: "de", label: "German", nativeName: "Deutsch", dir: "ltr" },
  { code: "ar", label: "Arabic", nativeName: "العربية", dir: "rtl" },
  { code: "hi", label: "Hindi", nativeName: "हिन्दी", dir: "ltr" },
];

export const TRANSLATABLE_LANGUAGES: LanguageCode[] = [
  "pt",
  "es",
  "fr",
  "de",
  "ar",
  "hi",
];

export function isSupportedLanguage(code: string): code is LanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === code);
}

export function getLanguageInfo(code: LanguageCode): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}
