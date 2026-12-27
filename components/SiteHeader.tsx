import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggleButton } from "@/components/ThemeToggleButton";

interface SiteHeaderProps {
  rightSlot?: React.ReactNode;
}

export function SiteHeader({ rightSlot }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-[var(--ink)] transition hover:opacity-90"
        >
          <BrandLogo size="md" />
          <span className="font-serif text-lg font-bold tracking-tight sm:text-xl">
            Parch Novels
          </span>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {rightSlot}
          <ThemeToggleButton />
        </div>
      </div>
    </header>
  );
}
