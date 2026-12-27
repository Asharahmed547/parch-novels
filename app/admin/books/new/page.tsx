import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminBookForm } from "@/components/AdminBookForm";
import { AdminShell } from "@/components/AdminShell";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "New Book — Parch Admin",
  robots: { index: false, follow: false },
};

async function NewBookContent() {
  const admin = await requireAdminPage();
  return (
    <AdminShell adminEmail={admin.email}>
      <AdminBookForm mode="create" />
    </AdminShell>
  );
}

export default function NewBookPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface-alt)]" />
        </div>
      }
    >
      <NewBookContent />
    </Suspense>
  );
}
