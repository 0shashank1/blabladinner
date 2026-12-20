import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return <main className="container-content py-10"><Skeleton className="h-5 w-32" /><Skeleton className="h-12 w-72 mt-3" /><Skeleton className="h-64 w-full mt-8 rounded-[var(--r-xl)]" /></main>;
}
