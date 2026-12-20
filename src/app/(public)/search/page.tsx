import { Suspense } from "react";
import { SearchResults } from "@/features/discovery/components/search-results";
import { Skeleton } from "@/components/ui/skeleton";

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchLoading />}>
      <SearchResults />
    </Suspense>
  );
}

function SearchLoading() {
  return (
    <main className="mx-auto w-full max-w-[1760px] px-4 sm:px-6 lg:px-8 py-10">
      <Skeleton className="h-16 w-full max-w-3xl mx-auto rounded-pill" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/3] w-full rounded-[var(--r-lg)]" />
        ))}
      </div>
    </main>
  );
}
