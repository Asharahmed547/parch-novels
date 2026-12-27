import Image from "next/image";
import { BookOpen } from "lucide-react";

interface BookCoverProps {
  src: string | null | undefined;
  title: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

export function BookCover({
  src,
  title,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 220px",
  priority = false,
  className = "",
}: BookCoverProps) {
  const altText = `${title} novel cover art`;

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] shadow-sm ${className}`}
    >
      {src ? (
        <Image
          src={src}
          alt={altText}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EFE6D5] via-[#E5D5BA] to-[#D4BD98] p-4 text-center dark:from-[#2B241D] dark:via-[#221C16] dark:to-[#191410]">
          <BookOpen className="mb-2 h-8 w-8 text-[var(--accent)] opacity-80" />
          <span className="line-clamp-3 font-serif text-sm font-semibold leading-snug text-[var(--ink)]">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
