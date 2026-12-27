import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Layers } from "lucide-react";
import { BookCover } from "@/components/BookCover";
import { ChapterList } from "@/components/ChapterList";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BookDetailSkeleton } from "@/components/Skeletons";
import { getBookBySlug, getPublishedBookSlugs } from "@/lib/data";
import {
  buildBookJsonLd,
  buildCanonicalUrl,
  truncateDescription,
} from "@/lib/seo";

export async function generateStaticParams() {
  const slugs = await getPublishedBookSlugs();
  if (slugs.length === 0) {
    return [{ slug: "__placeholder__" }];
  }
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    return { title: "Novel Not Found" };
  }

  const book = await getBookBySlug(slug);
  if (!book) {
    return {
      title: "Novel Not Found",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildCanonicalUrl(`/books/${book.slug}`);
  const description = truncateDescription(book.summary);

  return {
    title: book.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "book",
      title: `${book.title} | Parch Novels`,
      description,
      url: canonical,
      images: book.cover_url
        ? [{ url: book.cover_url, alt: `${book.title} cover image` }]
        : undefined,
    },
    twitter: {
      card: book.cover_url ? "summary_large_image" : "summary",
      title: `${book.title} | Parch Novels`,
      description,
      images: book.cover_url ? [book.cover_url] : undefined,
    },
  };
}

async function BookDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    notFound();
  }

  const book = await getBookBySlug(slug);
  if (!book) {
    notFound();
  }

  const firstChapter = book.chapters[0] ?? null;
  const jsonLd = buildBookJsonLd(book, book.chapters.length);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Library
          </Link>
        </nav>

        <article className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-8">
          <div className="grid gap-6 md:grid-cols-[220px_1fr] md:gap-8">
            <div className="mx-auto w-44 sm:w-52 md:w-full">
              <BookCover
                src={book.cover_url}
                title={book.title}
                priority
                sizes="(max-width: 768px) 208px, 220px"
              />
            </div>

            <div className="flex flex-col items-start">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    book.status === "completed"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {book.status}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-muted)]">
                  <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {book.chapters.length}{" "}
                  {book.chapters.length === 1 ? "Chapter" : "Chapters"}
                </span>
              </div>

              <h1 className="mb-3 font-serif text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
                {book.title}
              </h1>

              {book.genres && book.genres.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {book.genres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)]"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <div className="mb-6 text-sm leading-relaxed whitespace-pre-line text-[var(--ink-muted)] sm:text-base">
                {book.summary ||
                  "No synopsis has been provided for this novel yet."}
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-3">
                {firstChapter ? (
                  <Link
                    href={`/books/${book.slug}/${firstChapter.chapter_number}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] sm:text-base"
                  >
                    <BookOpen className="h-4 w-4" />
                    Start Reading (Ch. {firstChapter.chapter_number})
                  </Link>
                ) : (
                  <span className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-5 py-2.5 text-sm font-medium text-[var(--ink-muted)]">
                    Chapters Coming Soon
                  </span>
                )}
              </div>
            </div>
          </div>
        </article>

        <ChapterList bookSlug={book.slug} chapters={book.chapters} />
      </main>
    </>
  );
}

export default function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <Suspense fallback={<BookDetailSkeleton />}>
        <BookDetailContent params={params} />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
