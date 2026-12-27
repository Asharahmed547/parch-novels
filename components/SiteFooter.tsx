import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <div>
            <p className="font-serif text-base font-semibold tracking-tight text-[var(--ink)]">
              Parch Novels
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              Timeless web fiction, crafted for uninterrupted reading.
            </p>
          </div>
        </div>
        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-5 text-sm text-[var(--ink-muted)]"
        >
          <Link href="/" className="transition hover:text-[var(--ink)]">
            Library
          </Link>
          <Link
            href="/#latest-chapters"
            className="transition hover:text-[var(--ink)]"
          >
            Latest Chapters
          </Link>
          <Link
            href="/sitemap.xml"
            className="transition hover:text-[var(--ink)]"
          >
            Sitemap
          </Link>
        </nav>
      </div>
    </footer>
  );
}
