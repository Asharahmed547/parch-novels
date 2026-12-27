import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminChapterForm } from "@/components/AdminChapterForm";
import { AdminShell } from "@/components/AdminShell";
import { requireAdminPage } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { Book } from "@/types/database";

export const metadata: Metadata = {
  title: "New Chapter — Parch Admin",
  robots: { index: false, follow: false },
};

async function NewChapterContent({
  searchParams,
}: {
  searchParams: Promise<{ bookId?: string }>;
}) {
  const admin = await requireAdminPage();
  const resolvedSearch = await searchParams;

  const supabase = createSupabaseAdminClient();
  const { data: books } = await supabase
    .from("books")
    .select("id, title, slug")
    .order("created_at", { ascending: false });

  return (
    <AdminShell adminEmail={admin.email}>
      <AdminChapterForm
        mode="create"
        books={(books ?? []) as Array<Pick<Book, "id" | "title" | "slug">>}
        defaultBookId={resolvedSearch.bookId}
      />
    </AdminShell>
  );
}

export default function NewChapterPage({
  searchParams,
}: {
  searchParams: Promise<{ bookId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-80 animate-pulse rounded-2xl bg-[var(--surface-alt)]" />
        </div>
      }
    >
      <NewChapterContent searchParams={searchParams} />
    </Suspense>
  );
}
