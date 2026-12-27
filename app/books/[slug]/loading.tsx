import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BookDetailSkeleton } from "@/components/Skeletons";

export default function BookDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <BookDetailSkeleton />
      <SiteFooter />
    </div>
  );
}
