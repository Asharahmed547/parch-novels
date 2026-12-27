import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBookForm } from "@/components/AdminBookForm";
import { AdminShell } from "@/components/AdminShell";
import { requireAdminPage } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { Book } from "@/types/database";

export const metadata: Metadata = {
  title: "Edit Book — Parch Admin",
  robots: { index: false, follow: false },
};

async function EditBookContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage();
  const { id } = await params;

  const supabase = createSupabaseAdminClient();
  const { data: book } = await supabase
    .from("books")
    .select("id, slug, title, summary, cover_url, genres, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!book) {
    notFound();
  }

  return (
    <AdminShell adminEmail={admin.email}>
      <AdminBookForm mode="edit" initialBook={book as Book} />
    </AdminShell>
  );
}

export default function EditBookPage({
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
      <EditBookContent params={params} />
    </Suspense>
  );
}
