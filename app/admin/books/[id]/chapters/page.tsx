import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AdminBookChaptersClient,
  type AdminChapterRow,
} from "@/components/AdminBookChaptersClient";
import { AdminShell } from "@/components/AdminShell";
import { requireAdminPage } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { Book } from "@/types/database";

export const metadata: Metadata = {
  title: "Manage Chapters — Parch Admin",
  robots: { index: false, follow: false },
};

async function BookChaptersContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage();
  const { id } = await params;

  const supabase = createSupabaseAdminClient();
  const [{ data: book }, { data: chaptersData }] = await Promise.all([
    supabase
      .from("books")
      .select("id, slug, title, summary, cover_url, genres, status, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("chapters")
      .select(
        "id, book_id, chapter_number, is_published, created_at, chapter_translations(title, language_code)"
      )
      .eq("book_id", id)
      .order("chapter_number", { ascending: true }),
  ]);

  if (!book) {
    notFound();
  }

  const chapters: AdminChapterRow[] = (chaptersData ?? [])
    .map((ch) => {
      const translations = Array.isArray(ch.chapter_translations)
        ? ch.chapter_translations
        : [];
      const en = translations.find((t) => t.language_code === "en");
      return {
        id: ch.id,
        book_id: ch.book_id,
        chapter_number: Number(ch.chapter_number),
        is_published: ch.is_published,
        created_at: ch.created_at,
        title:
          (en ?? translations[0])?.title ||
          `Chapter ${Number(ch.chapter_number)}`,
        languages: translations.map((t) => t.language_code),
      };
    })
    .sort((a, b) => a.chapter_number - b.chapter_number);

  return (
    <AdminShell adminEmail={admin.email}>
      <AdminBookChaptersClient book={book as Book} initialChapters={chapters} />
    </AdminShell>
  );
}

export default function BookChaptersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface-alt)]" />
        </div>
      }
    >
      <BookChaptersContent params={params} />
    </Suspense>
  );
}
