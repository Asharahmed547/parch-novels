import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterReader } from "@/components/ChapterReader";
import { ChapterReaderSkeleton } from "@/components/Skeletons";
import {
  getChapterReaderData,
  getPublishedBookAndChapterParams,
} from "@/lib/data";
import {
  buildCanonicalUrl,
  buildChapterJsonLd,
  truncateDescription,
} from "@/lib/seo";

export async function generateStaticParams() {
  const params = await getPublishedBookAndChapterParams();
  if (params.length === 0) {
    return [{ slug: "__placeholder__", chapter: "1" }];
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}): Promise<Metadata> {
  const { slug, chapter } = await params;
  if (slug === "__placeholder__") {
    return { title: "Chapter Not Found" };
  }

  const data = await getChapterReaderData(slug, chapter);
  if (!data) {
    return {
      title: "Chapter Not Found",
      robots: { index: false, follow: false },
    };
  }

  const enTranslation =
    data.translations.find((t) => t.language_code === "en") ??
    data.translations[0];
  const chapterTitle = enTranslation?.title || data.chapter.title;
  const excerpt = truncateDescription(
    enTranslation?.content || data.book.summary
  );
  const canonical = buildCanonicalUrl(
    `/books/${data.book.slug}/${data.chapter.chapter_number}`
  );
  const pageTitle = `Chapter ${data.chapter.chapter_number}: ${chapterTitle} — ${data.book.title}`;

  return {
    title: pageTitle,
    description: excerpt,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: `${pageTitle} | Parch Novels`,
      description: excerpt,
      url: canonical,
      images: data.book.cover_url
        ? [{ url: data.book.cover_url, alt: `${data.book.title} cover art` }]
        : undefined,
    },
    twitter: {
      card: data.book.cover_url ? "summary_large_image" : "summary",
      title: `${pageTitle} | Parch Novels`,
      description: excerpt,
      images: data.book.cover_url ? [data.book.cover_url] : undefined,
    },
  };
}

async function ChapterPageContent({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  const { slug, chapter } = await params;
  if (slug === "__placeholder__") {
    notFound();
  }

  const data = await getChapterReaderData(slug, chapter);
  if (!data) {
    notFound();
  }

  const enTranslation =
    data.translations.find((t) => t.language_code === "en") ??
    data.translations[0];

  const jsonLd = buildChapterJsonLd({
    book: data.book,
    chapter: data.chapter,
    chapterTitle: enTranslation?.title || data.chapter.title,
    languageCode: enTranslation?.language_code || "en",
    excerpt: enTranslation?.content || data.book.summary || "",
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ChapterReader
        book={data.book}
        chapter={data.chapter}
        initialTranslations={data.translations}
        allChapters={data.allChapters}
        prevChapter={data.prevChapter}
        nextChapter={data.nextChapter}
      />
    </>
  );
}

export default function ChapterPage({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  return (
    <Suspense fallback={<ChapterReaderSkeleton />}>
      <ChapterPageContent params={params} />
    </Suspense>
  );
}
