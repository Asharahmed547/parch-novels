import type { Metadata } from "next";
import { HomeCatalog } from "@/components/HomeCatalog";
import { SiteFooter } from "@/components/SiteFooter";
import { getLatestUpdatedChapters, getPublishedBooks } from "@/lib/data";
import { buildCanonicalUrl, getSiteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Parch Novels — Free Web Novels & Serialized Fiction",
  description:
    "Read free web novels, fantasy epics, romance, and serialized fiction on Parch Novels with instant multi-language support and a distraction-free reader.",
  alternates: {
    canonical: buildCanonicalUrl("/"),
  },
  openGraph: {
    title: "Parch Novels — Free Web Novels & Serialized Fiction",
    description:
      "Read free web novels, fantasy epics, romance, and serialized fiction on Parch Novels.",
    url: buildCanonicalUrl("/"),
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Parch Novels — Free Web Novels & Serialized Fiction",
    description:
      "Read free web novels, fantasy epics, romance, and serialized fiction on Parch Novels.",
  },
};

export default async function HomePage() {
  const [books, latestChapters] = await Promise.all([
    getPublishedBooks(),
    getLatestUpdatedChapters(12),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Parch Novels",
    url: getSiteUrl(),
    description:
      "Modern literary web novel publishing platform for free online fiction.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomeCatalog books={books} latestChapters={latestChapters} />
      <SiteFooter />
    </>
  );
}
