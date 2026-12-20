import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="container-content py-10">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-12 w-full max-w-2xl mt-3" />
      <Skeleton className="h-5 w-80 mt-4" />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <div>
          <Skeleton className="aspect-[16/9] w-full rounded-[var(--r-xl)]" />
          <Skeleton className="h-8 w-56 mt-8" />
          <Skeleton className="h-24 w-full mt-4" />
        </div>
        <Skeleton className="h-[420px] w-full rounded-[var(--r-xl)]" />
      </div>
    </main>
  );
}
