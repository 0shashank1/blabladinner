import { Suspense } from "react";
import { MenuEditor } from "./menu-editor";
import { Skeleton } from "@/components/ui/skeleton";

export default function MenuEditorPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-3" /><Skeleton className="h-64 w-full mt-8 rounded-[var(--r-xl)]" /></main>}>
      <MenuEditor params={params} />
    </Suspense>
  );
}
