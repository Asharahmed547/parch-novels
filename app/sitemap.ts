import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getSitemapEntries } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://parch-novels.vercel.app"
  )
    .trim()
    .replace(/\/+$/, "");

  const { books, chapters } = await getSitemapEntries();

  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  for (const book of books) {
    entries.push({
      url: `${baseUrl}/books/${book.slug}`,
      lastModified: new Date(book.created_at),
      changeFrequency: "daily",
      priority: 0.9,
    });
  }

  for (const chapter of chapters) {
    entries.push({
      url: `${baseUrl}/books/${chapter.slug}/${chapter.chapter_number}`,
      lastModified: new Date(chapter.created_at),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return entries;
}
