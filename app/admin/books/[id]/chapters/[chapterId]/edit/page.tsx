import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminChapterForm } from "@/components/AdminChapterForm";
import { AdminShell } from "@/components/AdminShell";
import { requireAdminPage } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { Book, ChapterTranslation } from "@/types/database";

export const metadata: Metadata = {
  title: "Edit Chapter — Parch Admin",
  robots: { index: false, follow: false },
};

async function EditBookChapterContent({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  const admin = await requireAdminPage();
  const { id, chapterId } = await params;

  const supabase = createSupabaseAdminClient();
  const [{ data: chapter }, { data: books }] = await Promise.all([
    supabase
      .from("chapters")
      .select(
        "id, book_id, chapter_number, is_published, chapter_translations(id, chapter_id, language_code, title, content, created_at)"
      )
      .eq("id", chapterId)
      .eq("book_id", id)
      .maybeSingle(),
    supabase
      .from("books")
      .select("id, title, slug")
      .order("created_at", { ascending: false }),
  ]);

  if (!chapter) {
    notFound();
  }

  const translations = (
    Array.isArray(chapter.chapter_translations)
      ? chapter.chapter_translations
      : []
  ) as ChapterTranslation[];
  const en =
    translations.find((t) => t.language_code === "en") ?? translations[0];

  return (
    <AdminShell adminEmail={admin.email}>
      <AdminChapterForm
        mode="edit"
        books={(books ?? []) as Array<Pick<Book, "id" | "title" | "slug">>}
        initialChapter={{
          id: chapter.id,
          book_id: chapter.book_id,
          chapter_number: Number(chapter.chapter_number),
          is_published: chapter.is_published,
          title: en?.title ?? "",
          content: en?.content ?? "",
        }}
        initialTranslations={translations}
      />
    </AdminShell>
  );
}

export default function EditBookChapterPage({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-80 animate-pulse rounded-2xl bg-[var(--surface-alt)]" />
        </div>
      }
    >
      <EditBookChapterContent params={params} />
    </Suspense>
  );
}
