import { Suspense } from "react";
import type { Metadata } from "next";
import {
  AdminDashboardClient,
  type AdminBookRow,
} from "@/components/AdminDashboardClient";
import { AdminShell } from "@/components/AdminShell";
import { AdminDashboardSkeleton } from "@/components/Skeletons";
import { requireAdminPage } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { BookStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

async function AdminDashboardContent() {
  const admin = await requireAdminPage();
  const supabase = createSupabaseAdminClient();

  const { data } = await supabase
    .from("books")
    .select(
      "id, slug, title, summary, cover_url, genres, status, created_at, chapters(id, is_published)"
    )
    .order("created_at", { ascending: false });

  const books: AdminBookRow[] = (data ?? []).map((row) => {
    const chapters = Array.isArray(row.chapters) ? row.chapters : [];
    const publishedChapters = chapters.filter((c) => c.is_published).length;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      cover_url: row.cover_url,
      genres: row.genres ?? [],
      status: row.status as BookStatus,
      created_at: row.created_at,
      totalChapters: chapters.length,
      publishedChapters,
    };
  });

  return (
    <AdminShell adminEmail={admin.email}>
      <AdminDashboardClient initialBooks={books} />
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
