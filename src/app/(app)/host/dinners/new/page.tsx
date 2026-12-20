import { Suspense } from "react";
import { DinnerWizard } from "./dinner-wizard";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewDinnerPage() {
  return (
    <Suspense fallback={<main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-3" /><Skeleton className="h-96 w-full mt-8 rounded-[var(--r-xl)]" /></main>}>
      <DinnerWizard />
    </Suspense>
  );
}
