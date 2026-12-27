import { BrandLogo } from "@/components/BrandLogo";

function Bone({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-[var(--surface-alt)] ${className}`}
    />
  );
}

export function HomePageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      {/* Header skeleton */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <span className="block font-serif text-lg font-bold leading-none tracking-tight sm:text-xl">
                Parch Novels
              </span>
              <span className="hidden text-[11px] text-[var(--ink-muted)] sm:block">
                Free Web Fiction Library
              </span>
            </div>
          </div>

          <Bone className="order-3 h-9 w-full sm:order-2 sm:max-w-md sm:flex-1" />

          <div className="order-2 flex items-center gap-2 sm:order-3">
            <Bone className="hidden h-8 w-24 md:block" />
            <Bone className="h-9 w-9" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Featured Hero Skeleton */}
        <section
          aria-label="Loading featured novel"
          className="mb-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-8"
        >
          <div className="grid items-center gap-6 md:grid-cols-[200px_1fr] lg:grid-cols-[220px_1fr]">
            <Bone className="mx-auto aspect-[2/3] w-40 rounded-xl sm:w-48 md:w-full" />
            <div className="space-y-4">
              <div className="flex gap-2">
                <Bone className="h-6 w-28 rounded-full" />
                <Bone className="h-6 w-20 rounded-full" />
              </div>
              <Bone className="h-9 w-3/4 max-w-md" />
              <div className="space-y-2 max-w-2xl">
                <Bone className="h-4 w-full" />
                <Bone className="h-4 w-11/12" />
                <Bone className="h-4 w-3/4" />
              </div>
              <div className="flex gap-2">
                <Bone className="h-6 w-16 rounded-md" />
                <Bone className="h-6 w-20 rounded-md" />
                <Bone className="h-6 w-16 rounded-md" />
              </div>
              <Bone className="h-10 w-36 rounded-xl" />
            </div>
          </div>
        </section>

        {/* Genre Pills Skeleton */}
        <div className="mb-6 flex items-center gap-2 overflow-hidden">
          <Bone className="h-8 w-16 rounded-full" />
          <Bone className="h-8 w-20 rounded-full" />
          <Bone className="h-8 w-24 rounded-full" />
          <Bone className="h-8 w-20 rounded-full" />
          <Bone className="h-8 w-24 rounded-full" />
        </div>

        {/* Book Grid Skeleton */}
        <section aria-label="Loading library" className="mb-14">
          <div className="mb-5 flex items-baseline justify-between">
            <Bone className="h-7 w-40" />
            <Bone className="h-4 w-16" />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="flex flex-col">
                <Bone className="aspect-[2/3] w-full rounded-xl" />
                <Bone className="mt-2.5 h-4 w-16 rounded-full" />
                <Bone className="mt-1.5 h-4 w-11/12" />
                <Bone className="mt-1 h-4 w-2/3" />
              </div>
            ))}
          </div>
        </section>

        {/* Latest Chapters Skeleton */}
        <section aria-label="Loading latest chapters">
          <Bone className="mb-5 h-7 w-56" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <Bone className="aspect-[2/3] w-12 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Bone className="h-3 w-24" />
                  <Bone className="h-4 w-5/6" />
                  <Bone className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export function BookDetailSkeleton() {
  return (
    <main
      aria-label="Loading novel details"
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10"
    >
      <Bone className="mb-6 h-5 w-32" />

      <div className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-8">
        <div className="grid gap-6 md:grid-cols-[220px_1fr] md:gap-8">
          <Bone className="mx-auto aspect-[2/3] w-44 rounded-xl sm:w-52 md:w-full" />
          <div className="flex flex-col space-y-4">
            <div className="flex gap-2">
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-6 w-24 rounded-full" />
            </div>
            <Bone className="h-9 w-3/4 max-w-md" />
            <div className="flex gap-2">
              <Bone className="h-6 w-16 rounded-md" />
              <Bone className="h-6 w-20 rounded-md" />
              <Bone className="h-6 w-18 rounded-md" />
            </div>
            <div className="space-y-2.5 pt-1">
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-11/12" />
              <Bone className="h-4 w-4/5" />
            </div>
            <div className="pt-3">
              <Bone className="h-11 w-44 rounded-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* Chapter List Skeleton */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Bone className="h-7 w-44" />
          <Bone className="h-9 w-28" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3"
            >
              <div className="w-3/4 space-y-1.5">
                <Bone className="h-4 w-full" />
                <Bone className="h-3 w-24" />
              </div>
              <Bone className="h-4 w-4 rounded" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export function ChapterReaderSkeleton() {
  return (
    <div
      aria-label="Loading chapter"
      className="min-h-screen bg-[var(--reader-bg,var(--bg))] transition-colors duration-200"
    >
      {/* Top Reader Toolbar Skeleton */}
      <header className="sticky top-0 z-40 border-b border-[var(--reader-border,var(--border))] bg-[var(--reader-bg,var(--bg))]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 animate-pulse rounded-lg bg-[var(--reader-surface-alt,var(--surface-alt))] sm:w-36" />
            <div className="hidden h-4 w-12 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))] sm:block" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 animate-pulse rounded-lg bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-9 w-9 animate-pulse rounded-lg bg-[var(--reader-surface-alt,var(--surface-alt))] sm:w-24" />
            <div className="h-9 w-9 animate-pulse rounded-lg bg-[var(--reader-surface-alt,var(--surface-alt))] sm:w-24" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        {/* Top Prev / Contents / Next Skeleton */}
        <div className="mb-8 flex items-center justify-between gap-2">
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--reader-surface-alt,var(--surface-alt))]" />
        </div>

        {/* Chapter Heading Skeleton */}
        <div className="mb-8 border-b border-[var(--reader-border,var(--border))] pb-6">
          <div className="mb-2.5 h-3.5 w-48 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          <div className="h-9 w-4/5 animate-pulse rounded-lg bg-[var(--reader-surface-alt,var(--surface-alt))]" />
        </div>

        {/* Readable Paragraph Lines Skeleton */}
        <div className="space-y-6">
          <div className="space-y-2.5">
            <div className="h-4 w-full animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-full animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          </div>
          <div className="space-y-2.5">
            <div className="h-4 w-full animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-10/12 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          </div>
          <div className="space-y-2.5">
            <div className="h-4 w-full animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--reader-surface-alt,var(--surface-alt))]" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div
      aria-label="Loading admin dashboard"
      className="min-h-screen bg-[var(--bg)] text-[var(--ink)]"
    >
      {/* Admin Header Skeleton */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <span className="font-serif text-lg font-bold tracking-tight">
                Parch Admin
              </span>
            </div>
            <div className="hidden gap-2 sm:flex">
              <Bone className="h-8 w-24" />
              <Bone className="h-8 w-24" />
              <Bone className="h-8 w-28" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Bone className="h-9 w-9" />
            <Bone className="h-9 w-20" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-8">
          {/* Title & Action Buttons */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <Bone className="h-8 w-56" />
              <Bone className="h-4 w-72" />
            </div>
            <div className="flex gap-2.5">
              <Bone className="h-10 w-32 rounded-xl" />
              <Bone className="h-10 w-28 rounded-xl" />
            </div>
          </div>

          {/* 3 Stats Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
              >
                <Bone className="h-3.5 w-28" />
                <Bone className="mt-3 h-9 w-16" />
              </div>
            ))}
          </div>

          {/* Novels Table Skeleton */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <div className="border-b border-[var(--border)] px-5 py-4">
              <Bone className="h-6 w-28" />
            </div>
            <div className="divide-y divide-[var(--border)]">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex items-center gap-4">
                    <Bone className="aspect-[2/3] w-12 shrink-0 rounded-lg" />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Bone className="h-5 w-48" />
                        <Bone className="h-5 w-16 rounded-full" />
                      </div>
                      <Bone className="h-3.5 w-64" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Bone className="h-8 w-16" />
                    <Bone className="h-8 w-20" />
                    <Bone className="h-8 w-16" />
                    <Bone className="h-8 w-18" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
