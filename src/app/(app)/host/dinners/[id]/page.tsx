import { Suspense } from "react";
import { DinnerManager } from "./dinner-manager";
import { Skeleton } from "@/components/ui/skeleton";

export default function ManageDinnerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-3" /><Skeleton className="h-96 w-full mt-8 rounded-[var(--r-xl)]" /></main>}>
      <DinnerManager params={params} />
    </Suspense>
  );
}
